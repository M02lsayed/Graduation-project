import joblib
import pandas as pd
import os

def predict_car_price(brand, model_name, year, fuel_type, transmission):
    """
    دالة بتأخذ مواصفات العربية وبترجع السعر المتوقع باستخدام موديل السيارات الجديدة.
    """
    current_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(current_dir, "new_cars_model.pkl")
    
    try:
        model_data = joblib.load(model_path)
    except FileNotFoundError:
        print(f"Error: Model file '{model_path}' not found!")
        return None
        
    model = model_data["model"]
    expected_features = model_data["features"]
    
    car_data = {
        "Brand": brand,
        "Model": model_name,
        "Year": year,
        "Fuel Type": fuel_type,
        "Transmission": transmission
    }
    
    df_input = pd.DataFrame([car_data])
    
    for col in expected_features:
        if col not in df_input.columns:
            df_input[col] = None
            
    df_input = df_input[expected_features]
    
    predicted_price = model.predict(df_input)[0]
    return predicted_price

if __name__ == "__main__":
    test_cars = [
        {"brand": "BMW", "model": "X6", "year": 2026, "fuel": "Gasoline", "trans": "Automatic"},
        {"brand": "Nissan", "model": "Navara", "year": 2026, "fuel": "Diesel", "trans": "Manual"},
    ]
    
    print("--- New Cars Predictions ---")
    for car in test_cars:
        print(f"Predicting price for: {car['brand']} {car['model']} ({car['year']})")
        price = predict_car_price(car['brand'], car['model'], car['year'], car['fuel'], car['trans'])
        if price is not None:
            print(f" Predicted Price: {price:,.2f} EGP ")
            print("-" * 40)
