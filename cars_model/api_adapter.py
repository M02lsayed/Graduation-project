import sys
import json
import sqlite3
import os

def get_options_internal():
    db_path = os.path.join(os.path.dirname(__file__), "data", "cars.db")
    if not os.path.exists(db_path):
        return {"error": f"Database not found at {db_path}"}
        
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    try:
        brands = [r[0] for r in cursor.execute("SELECT DISTINCT Brand FROM all_cars WHERE Brand IS NOT NULL").fetchall()]
        models = [r[0] for r in cursor.execute("SELECT DISTINCT Model FROM all_cars WHERE Model IS NOT NULL").fetchall()]
        fuel_types = [r[0] for r in cursor.execute("SELECT DISTINCT \"Fuel Type\" FROM all_cars WHERE \"Fuel Type\" IS NOT NULL").fetchall()]
        transmissions = [r[0] for r in cursor.execute("SELECT DISTINCT \"Transmission Type\" FROM all_cars WHERE \"Transmission Type\" IS NOT NULL").fetchall()]
        
        min_year = cursor.execute("SELECT MIN(Year) FROM all_cars").fetchone()[0]
        max_year = cursor.execute("SELECT MAX(Year) FROM all_cars").fetchone()[0]
        min_price = cursor.execute("SELECT MIN(Price_EGP) FROM all_cars WHERE Price_EGP IS NOT NULL AND Price_EGP > 0").fetchone()[0]
        max_price = cursor.execute("SELECT MAX(Price_EGP) FROM all_cars WHERE Price_EGP IS NOT NULL AND Price_EGP > 0").fetchone()[0]
        
        new_min = cursor.execute("SELECT MIN(Price_EGP) FROM all_cars WHERE Kilometers = 0 AND Price_EGP > 0").fetchone()[0] or 1000
        new_max = cursor.execute("SELECT MAX(Price_EGP) FROM all_cars WHERE Kilometers = 0 AND Price_EGP > 0").fetchone()[0] or max_price
        
        used_min_db = cursor.execute("SELECT MIN(Price_EGP) FROM all_cars WHERE Kilometers > 0 AND Price_EGP > 0").fetchone()[0] or 300000
        used_min = max(300000, used_min_db)
        used_max = cursor.execute("SELECT MAX(Price_EGP) FROM all_cars WHERE Kilometers > 0 AND Price_EGP > 0").fetchone()[0] or max_price
        
        lux_min = cursor.execute("SELECT MIN(Price_EGP) FROM all_cars WHERE Price_EGP >= 2000000").fetchone()[0] or 2000000
        lux_max = cursor.execute("SELECT MAX(Price_EGP) FROM all_cars WHERE Price_EGP >= 2000000").fetchone()[0] or max_price
        return {
            "brands": sorted(brands),
            "models": sorted(models),
            "fuelTypes": sorted(fuel_types),
            "transmissionTypes": sorted(transmissions),
            "bodyTypes": [], # Not used anymore but kept for compatibility
            "ranges": {
                "year": {"min": min_year, "max": max_year},
                "price": {"min": min_price, "max": max_price},
                "types": {
                    "New Car": {"min": new_min, "max": new_max, "step": 100000},
                    "Used Car": {"min": used_min, "max": used_max, "step": 50000},
                    "Luxury Car": {"min": lux_min, "max": lux_max, "step": 500000}
                }
            }
        }
    except Exception as e:
        return {"error": str(e)}
    finally:
        conn.close()

def get_options():
    result = get_options_internal()
    print(json.dumps(result))

def predict_internal(payload):
    try:
        type_car = payload.get("typeCar")
        brand = payload.get("brand")
        model = payload.get("model")
        year = payload.get("year")
        fuel_type = payload.get("fuelType")
        transmission = payload.get("transmissionType")
        kilometers = payload.get("kilometers", 0)
        
        # Add the parent directory and used_car to sys.path to allow imports
        base_dir = os.path.dirname(__file__)
        sys.path.insert(0, base_dir)
        sys.path.insert(0, os.path.join(base_dir, "used_car"))
        
        import io
        old_stdout = sys.stdout
        sys.stdout = io.StringIO()
        
        try:
            if type_car == "New Car":
                from new_car.predict import predict_car_price
                price = predict_car_price(brand, model, year, fuel_type, transmission)
            else:
                from used_car.master_predict import predict_two_stage
                car_details = {
                    "Brand": brand,
                    "Model": model,
                    "Year": year,
                    "Fuel Type": fuel_type,
                    "Transmission": transmission,
                    "Kilometers": kilometers
                }
                price = predict_two_stage(car_details)
        finally:
            sys.stdout = old_stdout
            
        if price is None:
            return {"error": "Prediction returned None"}
            
        import datetime
        current_year = datetime.datetime.now().year
        if type_car == "New Car":
            confidence = 94
        else:
            try:
                age = max(0, current_year - int(year))
                confidence = 90 - (age * 1.2) - (int(kilometers) / 50000)
                confidence = max(50, min(99, int(confidence)))
            except:
                confidence = 85

        market_position = "fair"
        try:
            db_path = os.path.join(os.path.dirname(__file__), "data", "cars.db")
            conn = sqlite3.connect(db_path)
            cursor = conn.cursor()
            cursor.execute("SELECT AVG(Price_EGP) FROM all_cars WHERE Brand = ? AND Model = ? AND Year = ?", (brand, model, year))
            row = cursor.fetchone()
            if not row or not row[0]:
                cursor.execute("SELECT AVG(Price_EGP) FROM all_cars WHERE Brand = ? AND Model = ?", (brand, model))
                row = cursor.fetchone()
            
            if row and row[0]:
                avg_price = float(row[0])
                ratio = float(price) / avg_price
                if ratio <= 0.9:
                    market_position = "good-deal"
                elif ratio >= 1.1:
                    market_position = "high"
            conn.close()
        except:
            pass

        return {
            "estimatedPriceEgp": float(price),
            "confidence": confidence,
            "marketPosition": market_position
        }
    except Exception as e:
        return {"error": str(e)}

def predict(payload_str):
    try:
        payload = json.loads(payload_str)
        result = predict_internal(payload)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No command provided"}))
        sys.exit(1)
        
    cmd = sys.argv[1]
    if cmd == "get_options":
        get_options()
    elif cmd == "predict":
        if len(sys.argv) < 3:
            print(json.dumps({"error": "Missing payload"}))
            sys.exit(1)
        predict(sys.argv[2])
    else:
        print(json.dumps({"error": f"Unknown command {cmd}"}))
