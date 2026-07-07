import os
import pandas as pd
import numpy as np
import joblib

current_dir = os.path.dirname(os.path.abspath(__file__))
model_path = os.path.join(current_dir, "pkl", "model.pkl")

def predict_price(car_details):
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model not found at {model_path}")
    
    model_data = joblib.load(model_path)
    model = model_data["model"]
    features = model_data["features"]
    
    new_car_df = pd.DataFrame([car_details])
    new_car_df = new_car_df.reindex(columns=features, fill_value=np.nan)
    
    predicted_price = model.predict(new_car_df)[0]
    return predicted_price

if __name__ == "__main__":
    test_car = {
        "Brand": "Toyota",
        "Model": "Corolla",
        "Fuel Type": "Gasoline",
        "Transmission": "Automatic",
        "Year": 2003,
        "Kilometers": 600000
    }
    price = predict_price(test_car)
    print(f"Predicted Price (Normal): {price:,.2f} EGP")
