import pandas as pd
import numpy as np
import re
import datetime
from sklearn.model_selection import train_test_split, RandomizedSearchCV
from sklearn.preprocessing import OneHotEncoder
from sklearn.impute import SimpleImputer
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestRegressor
from scipy.stats import randint
import joblib
from sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error, r2_score


def load_and_clean_data(filepath):
    """Loads data, cleans the price column, and finds price and year columns."""
    if filepath.endswith('.csv'):
        df = pd.read_csv(filepath)
    elif filepath.endswith(('.xls', '.xlsx')):
        df = pd.read_excel(filepath)
    else:
        raise ValueError("Unsupported file format.")

    # Find price column
    price_col = next((col for col in df.columns if "price" in col.lower()), None)
    if not price_col:
        raise ValueError("No 'price' column found in the dataset.")

    # Find year column dynamically
    year_col = next((col for col in df.columns if "year" in col.lower()), None)

    if year_col:
        # Convert to numeric, handle any errors, then filter for >= 2024
        df[year_col] = pd.to_numeric(df[year_col], errors='coerce')
        df = df[df[year_col] >= 2024]

    # Drop rows where essential information is missing
    subset_to_drop = [price_col]
    df = df.dropna(subset=subset_to_drop)
    df = df.reset_index(drop=True)

    def clean_price(x):
        x = str(x)
        x = re.sub(r"[^\d.]", "", x)
        return float(x) if x != "" else np.nan

    df[price_col] = df[price_col].apply(clean_price)
    df = df.dropna(subset=[price_col])

    return df, price_col, year_col


def feature_engineering(df, year_col):
    """For new cars, age and mileage are irrelevant, so we drop them to improve the model."""
    # 🌟 Modified: We keep the year column to let the model learn price variation by year.
    if year_col:
        print(f"Kept '{year_col}' column as it helps the model differentiate prices across different years.")

    # Drop mileage/kilometers column if it exists, as new cars have zero mileage
    for col in list(df.columns):
        if col.lower() in ["mileage", "kilometers", "km"]:
            df = df.drop(col, axis=1)
            print(f"Dropped '{col}' column because new cars have ~0 mileage.")
        
    # Drop image URLs or link columns if they exist as they don't help the regression model
    cols_to_drop = [col for col in df.columns if "image" in col.lower() or "url" in col.lower() or "link" in col.lower()]
    if cols_to_drop:
        df = df.drop(cols_to_drop, axis=1)
        print(f"Dropped non-predictive columns: {cols_to_drop}")

    # Drop ID column as it's non-predictive
    id_col = next((col for col in df.columns if col.lower() == "id"), None)
    if id_col:
        df = df.drop(id_col, axis=1)
        print(f"Dropped '{id_col}' column.")

    return df


def build_pipeline(numeric_features, categorical_features):
    """Builds a full preprocessing and modeling pipeline."""
    numeric_transformer = Pipeline(
        steps=[("imputer", SimpleImputer(strategy="median"))]
    )

    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="constant", fill_value="missing")),
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, numeric_features),
            ("cat", categorical_transformer, categorical_features),
        ],
        remainder="passthrough",
    )

    regressor_with_transform = TransformedTargetRegressor(
        regressor=RandomForestRegressor(random_state=42),
        func=np.log1p,
        inverse_func=np.expm1
    )

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("regressor", regressor_with_transform),
        ]
    )

    return pipeline


def train_model(X, y, pipeline):
    """Splits data and trains the model using RandomizedSearchCV for hyperparameter tuning."""
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    # Define the parameter distribution for RandomizedSearchCV
    param_dist = {
        "regressor__regressor__n_estimators": randint(100, 500),
        "regressor__regressor__max_depth": [None] + list(np.arange(10, 31, 5)),
        "regressor__regressor__min_samples_split": randint(2, 11),
        "regressor__regressor__min_samples_leaf": randint(1, 5),
    }

    # Use RandomizedSearchCV to find the best hyperparameters
    search = RandomizedSearchCV(
        pipeline,
        param_distributions=param_dist,
        n_iter=30,  # Increased to find better parameters
        cv=5,       # Increased cv folds
        verbose=1,
        n_jobs=-1,  # Use all cores to speed up
        random_state=42,
    )

    print("Starting model tuning with RandomizedSearchCV...", flush=True)
    search.fit(X_train, y_train)

    print(f"Best parameters found: {search.best_params_}", flush=True)
    best_model = search.best_estimator_

    print("Evaluating model on the test set...", flush=True)
    score = best_model.score(X_test, y_test)  # type: ignore
    print(f"Optimized Model R^2 Score on Test Set: {score:.4f}", flush=True)

    return best_model, X_train, X_test, y_train, y_test


def evaluate_predictions(model, X_test, y_test):
    """Makes predictions and evaluates them based on a percentage difference."""
    predictions = model.predict(X_test)

    results = X_test.copy()
    results["Actual Price"] = y_test
    results["Predicted Price"] = predictions
    results["Difference"] = results["Actual Price"] - results["Predicted Price"]

    def evaluate(row):
        # Avoid division by zero
        if row["Actual Price"] == 0:
            return "Cannot Evaluate"

        diff_percent = row["Difference"] / row["Actual Price"]

        if diff_percent > 0.15:  # Predicted price is >15% lower than actual
            return "Good Deal "
        elif diff_percent < -0.15:  # Predicted price is >15% higher than actual
            return "Overpriced "
        else:
            return "Fair Price "

    results["Evaluation"] = results.apply(evaluate, axis=1)

    best_deals = (
        results[results["Evaluation"] == "Good Deal "]
        .sort_values(by="Difference", ascending=False)
        .head(10)
    )

    print("\n--- Top 10 Good Deals ---")
    # Select columns to display dynamically based on what's available
    cols_to_display = ["Actual Price", "Predicted Price", "Difference", "Evaluation"]
    for col in ["Brand", "brand", "Model", "model"]:
        if col in results.columns:
            cols_to_display.append(col)
            
    print(best_deals[cols_to_display])
    return results


def predict_new_car(model, train_columns, car_details):
    """Predicts the price of a new car, ensuring columns match the training data."""
    new_car_df = pd.DataFrame([car_details])

    # Align columns with the training data, filling missing ones with NaN
    new_car_df = new_car_df.reindex(columns=train_columns, fill_value=np.nan)

    predicted_price = model.predict(new_car_df)

    print(f"\n--- New Car Prediction ---")
    print(f"Car Details: {car_details}")
    print(f"Predicted Price: {predicted_price[0]:,.2f}")

    return predicted_price[0]


if __name__ == "__main__":
    print("Script started...", flush=True)

    # 1. Load and prepare data
    print("Step 1: Loading and cleaning data...", flush=True)
    # 🌟 Changed the file name to use the 'new_cars.xlsx' file existing in your directory 🌟
    import os
    current_dir = os.path.dirname(os.path.abspath(__file__))
    df, target_col, year_col = load_and_clean_data(os.path.join(current_dir, "new_cars.xlsx"))
    print("Data loaded. Starting feature engineering...", flush=True)
    df = feature_engineering(df.copy(), year_col)
    print("Step 1 complete.", flush=True)

    # 2. Define features and target
    print("Step 2: Defining features and target...", flush=True)
    features = [c for c in df.columns if c != target_col]
    X = df[features]
    y = df[target_col]
    print("Step 2 complete.", flush=True)

    # 3. Identify feature types
    print("Step 3: Identifying feature types...", flush=True)
    categorical_cols = X.select_dtypes(include=["object", "category"]).columns.tolist()
    numeric_cols = X.select_dtypes(include=["number"]).columns.tolist()
    print(
        f"Found {len(numeric_cols)} numeric features and {len(categorical_cols)} categorical features.",
        flush=True,
    )
    print("Step 3 complete.", flush=True)

    # 4. Build and train model
    print("Step 4: Building pipeline and training model...", flush=True)
    pipeline = build_pipeline(numeric_cols, categorical_cols)
    model, X_train, X_test, y_train, y_test = train_model(X, y, pipeline)
    print("Step 4 complete.", flush=True)

    # 5. Evaluate model predictions
    print("Step 5: Evaluating model predictions...", flush=True)
    results_df = evaluate_predictions(model, X_test, y_test)
    print("Step 5 complete.", flush=True)

    # 6. Predict price for a new car example
    print("Step 6: Predicting price for a new car example...", flush=True)
    
    # 🌟 Removed 'mileage' and 'car_age' because a new car naturally has 0 mileage and 0 age.
    # 🌟 Also changed the keys to uppercase to match the output from the scraper.
    new_car = {
        "Brand": "Toyota",
        "Model": "Corolla",
        "Fuel Type": "Gasoline",
        "Transmission": "Automatic",
        "Year": 2024
    }

    # Use X_train.columns to ensure consistency
    predicted_price = predict_new_car(model, X_train.columns, new_car)  # type: ignore

    # Example of comparing with an actual price
    actual_price = 1500000
    difference = actual_price - predicted_price

    print(f"Actual Price: {actual_price:,.2f}", flush=True)
    if actual_price > 0:
        diff_percent = difference / actual_price
        if diff_percent > 0.15:
            print("Conclusion: Good Deal", flush=True)
        elif diff_percent < -0.15:
            print("Conclusion: Overpriced", flush=True)
        else:
            print("Conclusion: Fair Price", flush=True)
    print("Step 6 complete.", flush=True)

    # 7. Save the trained model
    print("Step 7: Saving the model...", flush=True)
    model_data = {
        "model": model,
        "features": X_train.columns.tolist()
    }
    model_save_path = os.path.join(current_dir, "new_cars_model.pkl")
    joblib.dump(model_data, model_save_path)
    print(f"Model saved successfully to '{model_save_path}'.", flush=True)

    # 8. Final Performance Report
    y_pred = model.predict(X_test)  # type: ignore
    mae = mean_absolute_error(y_test, y_pred)
    mape = mean_absolute_percentage_error(y_test, y_pred) * 100
    r2 = r2_score(y_test, y_pred)

    print("\n" + "="*50, flush=True)
    print(" FINAL MODEL PERFORMANCE REPORT ", flush=True)
    print("="*50, flush=True)
    print(f"Accuracy (R² Score):   {r2:.2%}", flush=True)
    print(f"Average Error (MAE):   {mae:,.2f} EGP", flush=True)
    print(f"Average Error (MAPE):  {mape:.2f}%", flush=True)
    print("="*50 + "\n", flush=True)

    print("Script finished.", flush=True)
