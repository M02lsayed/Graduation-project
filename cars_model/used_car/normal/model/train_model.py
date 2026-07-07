import os
import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import train_test_split, RandomizedSearchCV
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.compose import TransformedTargetRegressor
from sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error, r2_score
from scipy.stats import randint
import re

current_dir = os.path.dirname(os.path.abspath(__file__))
base_dir = os.path.dirname(current_dir)
data_path = os.path.join(base_dir, "data", "normal_cars.xlsx")
model_save_path = os.path.join(base_dir, "pkl", "model.pkl")

def load_and_clean_data(file_path):
    df = pd.read_excel(file_path)
    price_col = next((col for col in df.columns if "price" in col.lower() or "سعر" in col.lower()), None)
    year_col = next((col for col in df.columns if "year" in col.lower()), None)

    if year_col:
        df[year_col] = pd.to_numeric(df[year_col], errors='coerce')

    df = df.dropna(subset=[price_col]).reset_index(drop=True)

    def clean_price(x):
        x = str(x)
        x = re.sub(r"[^\d.]", "", x)
        return float(x) if x != "" else np.nan

    df[price_col] = df[price_col].apply(clean_price)
    df = df.dropna(subset=[price_col])

    return df, price_col, year_col

def feature_engineering(df, year_col):
    cols_to_drop = [col for col in df.columns if "image" in col.lower() or "url" in col.lower() or "link" in col.lower()]
    if cols_to_drop:
        df = df.drop(cols_to_drop, axis=1)

    id_col = next((col for col in df.columns if col.lower() == "id"), None)
    if id_col:
        df = df.drop(id_col, axis=1)

    return df

def build_pipeline(numeric_features, categorical_features):
    numeric_transformer = Pipeline(steps=[("imputer", SimpleImputer(strategy="median"))])
    categorical_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="constant", fill_value="missing")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])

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

    return Pipeline(steps=[("preprocessor", preprocessor), ("regressor", regressor_with_transform)])

if __name__ == "__main__":
    print("Loading Normal Cars Data...")
    df, target_col, year_col = load_and_clean_data(data_path)
    df = feature_engineering(df, year_col)

    features = [c for c in df.columns if c != target_col]
    X = df[features]
    y = df[target_col]

    categorical_cols = X.select_dtypes(include=["object", "category"]).columns.tolist()
    numeric_cols = X.select_dtypes(include=["number"]).columns.tolist()

    pipeline = build_pipeline(numeric_cols, categorical_cols)

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    param_dist = {
        "regressor__regressor__n_estimators": randint(100, 500),
        "regressor__regressor__max_depth": [None] + list(np.arange(10, 31, 5)),
        "regressor__regressor__min_samples_split": randint(2, 11),
        "regressor__regressor__min_samples_leaf": randint(1, 5),
    }

    search = RandomizedSearchCV(
        pipeline,
        param_distributions=param_dist,
        n_iter=30,
        cv=5,
        verbose=1,
        n_jobs=2,
        random_state=42,
    )

    print("Training Model...")
    search.fit(X_train, y_train)
    model = search.best_estimator_

    y_pred = model.predict(X_test)  # type: ignore
    r2 = r2_score(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)
    mape = mean_absolute_percentage_error(y_test, y_pred) * 100

    print(f"R2: {r2:.2%} | MAE: {mae:,.2f} | MAPE: {mape:.2f}%")

    model_data = {"model": model, "features": X_train.columns.tolist()}
    joblib.dump(model_data, model_save_path)
    print(f"Model saved to {model_save_path}")
