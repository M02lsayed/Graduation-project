import sys
import os

# Add normal and luxury to path so we can import their predict modules
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.append(os.path.join(current_dir, "normal"))
sys.path.append(os.path.join(current_dir, "luxury"))

import normal.predict as normal_predict
import luxury.predict as luxury_predict

def predict_two_stage(car_details):
    print("--- Two-Stage Cascade Prediction ---")
    print(f"Car Details: {car_details}")
    
    # 1. Ask Normal Model First
    print("Asking Normal Model...")
    price = normal_predict.predict_price(car_details)
    
    # 2. Check if it breaches the luxury threshold
    if price >= 3500000:
        print(f"Price ({price:,.2f}) is >= 3.5M EGP. Routing to Luxury Model...")
        price = luxury_predict.predict_price(car_details)
        print(f">>> Final Prediction (Luxury): {price:,.2f} EGP <<<")
    else:
        print(f">>> Final Prediction (Normal): {price:,.2f} EGP <<<")
        
    return price

if __name__ == "__main__":
    # Test Normal Car
    normal_car = {
        "Brand": "Hyundai",
        "Model": "Elantra",
        "Fuel Type": "Gasoline",
        "Transmission": "Automatic",
        "Year": 2018,
        "Kilometers": 100000
    }
    
    # Test Luxury Car
    luxury_car = {
        "Brand": "Porsche",
        "Model": "Cayenne",
        "Fuel Type": "Gasoline",
        "Transmission": "Automatic",
        "Year": 2020,
        "Kilometers": 50000
    }
    
    print("\n[Test 1: Normal Car]")
    predict_two_stage(normal_car)
    
    print("\n[Test 2: Luxury Car]")
    predict_two_stage(luxury_car)
