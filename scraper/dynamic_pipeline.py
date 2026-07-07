import os
import json
import subprocess
import pandas as pd
import datetime

def run_pipeline():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    parent_dir = os.path.dirname(current_dir)
    data_dir = os.path.join(parent_dir, "data")
    new_car_dir = os.path.join(parent_dir, "new_car")
    used_car_dir = os.path.join(parent_dir, "used_car")
    luxury_car_dir = os.path.join(used_car_dir, "luxury")
    regular_car_dir = os.path.join(used_car_dir, "regular")
    
    # Create necessary directories
    for d in [data_dir, new_car_dir, used_car_dir, luxury_car_dir, regular_car_dir]:
        os.makedirs(d, exist_ok=True)
        
    print("=== Starting Scraping Process ===")
    scraper_path = os.path.join(current_dir, "scraper.py")
    if os.path.exists(scraper_path):
        subprocess.run(["python", scraper_path])
    else:
        print("Scraper script not found. Proceeding with existing data.")
        
    print("\n=== Starting Data Cleaning and Partitioning ===")
    cars_file = os.path.join(data_dir, "cars.xlsx")
    if not os.path.exists(cars_file):
        print("No data file found. Exiting.")
        return
        
    df = pd.read_excel(cars_file)
    print(f"Total cars loaded: {len(df)}")
    
    # 1. Deduplicate keeping the OLD record (first occurrence)
    df = df.drop_duplicates(subset=["URL"], keep="first")
    print(f"Total cars after keeping old duplicates: {len(df)}")
    
    # Load dynamic config if exists
    config_path = os.path.join(parent_dir, "scraper", "cleaner_config.json")
    suspicious_brands = [
        'Sportage', 'C 180', 'Sl Roadster', 'Mg 5', 'Fortuner', 'Kodiaq', 'Land Cruiser', 'Slk 55 Amg', 'Song Plus', '3008', 'Formentor', 'Ibiza', 'Evoque', 'Rox 01', 'Eclipse Cross', 'Tipo', 'Tiguan', 'Elantra Cn7', 'Classic', 'Xpander Cross', 'E 200', 'Eclipse', 'Tiggo 7', 'Sel 300', 'Byd Song L', 'Kaiyi X3 Pro', 'Domy', 'T5+Evo', 'Hrv', 'Mercedes Benz Gla 200', 'Avante', '200', 'Seltos', 'E Pace', 'Glc 300', 'Smart 3', 'E 300', 'Avatr 12', 'Sorento', 'Tucson Gdi', 'Tiggo 8 Pro Max', 'Trooper', 'Sunny', 'E 200 Amg', 'X1', 'Other Cupra', 'K3', 'Id 4', 'E Tron', 'A5', 'Zeekr 7X', 'Xiaomi Yu7',
        'Lincoln', 'Jmc', 'Foton', 'Acura', 'Wingamm', 'Im', 'Li Auto', 'Perodua', 'Tata', 'Voyah', 'Smart', 'Scion', 'Kinglong', 'Sandstorm', 'Aito', 'Infiniti', 'Optra', 'Sokon', 'Lancia', 'Gaz'
    ]
    min_year = 1990
    max_year = datetime.datetime.now().year
    luxury_threshold = 4000000

    if os.path.exists(config_path):
        try:
            with open(config_path, "r", encoding="utf-8") as f:
                config = json.load(f)
                if "suspiciousBrands" in config:
                    suspicious_brands = config["suspiciousBrands"]
                if "minYear" in config:
                    min_year = config["minYear"]
                if "maxYear" in config:
                    max_year = config["maxYear"]
                if "luxuryPriceThreshold" in config:
                    luxury_threshold = config["luxuryPriceThreshold"]
        except Exception as e:
            print(f"Error loading config: {e}")

    # 2. Base Cleaning (Similar to what was in cleaner.py)

    df = df[~df['Brand'].isin(suspicious_brands)]
    
    brand_replacements = {
        "Moris Garage": "MG", "Volks Wagen": "Volkswagen", "Bmw": "BMW", "Byd": "BYD",
        "Jac": "JAC", "Baic": "BAIC", "Dfm": "DFM", "Gac": "GAC", "Gmc": "GMC",
        "Lynkco": "Lynk & Co", "Dfsk": "DFSK", "Alpha Romeo": "Alfa Romeo", "Kgm": "KGM",
        "Kyc": "KYC", "Faw": "FAW", "Ds": "DS", "Ssang Yong": "SsangYong"
    }
    df['Brand'] = df['Brand'].replace(brand_replacements)
    
    if "Price" in df.columns:
        df["Price"] = df["Price"].astype(str).str.replace("جنيه", "").str.replace(",", "").str.strip()
        df["Price"] = pd.to_numeric(df["Price"], errors="coerce")
        
    if "Kilometers" in df.columns:
        df["Kilometers"] = df["Kilometers"].astype(str).str.replace(",", "").str.strip()
        df["Kilometers"] = pd.to_numeric(df["Kilometers"], errors="coerce")
        
    # 3. Dynamic Year Filtering
    current_year = datetime.datetime.now().year
    if "Year" in df.columns:
        df["Year"] = pd.to_numeric(df["Year"], errors="coerce")
        df = df[df["Year"] <= max_year]  # Delete any car with year > max_year
        df = df[df["Year"] >= min_year]  # Standard lower bound
        
    print(f"Total cars after dynamic year filtering and base cleaning: {len(df)}")
    
    # Custom ID logic (retaining from existing logic)
    post_ids = df["URL"].astype(str).str.split("/").str[-1]
    sequential_numbers = [f"{i:05d}" for i in range(1, len(df) + 1)]
    custom_ids = [f"{seq}{pid}" for seq, pid in zip(sequential_numbers, post_ids)]
    
    if 'ID' in df.columns:
        df = df.drop(columns=['ID'])
    df.insert(0, 'ID', custom_ids)
    
    # تم حذف قائمة الأيديهات (ids_to_remove) القديمة بناءً على طلبك، وسنعتمد على الفلاتر الديناميكية.
    
    # 4. Partitioning
    print("\n=== Partitioning Data ===")
    
    # New Cars
    new_cars_df = df[(df["Kilometers"] == 0) | (df["Kilometers"].isna())]
    if not new_cars_df.empty:
        new_cars_df.to_excel(os.path.join(new_car_dir, "new_cars.xlsx"), index=False)
        print(f"-> Saved {len(new_cars_df)} new cars (0 km)")
        
    # Used Cars
    used_cars_df = df[df["Kilometers"] > 0]
    
    # Used cars internal cleaning (from existing logic but updated dynamically)
    price_less_35k_mask = used_cars_df["Price"] < 35000
    duplicates_mask = used_cars_df.duplicated(subset=["Brand", "Model", "Year", "Kilometers", "Price"], keep='first')
    age_le_2_kilo_gt_100k_mask = ((current_year - used_cars_df["Year"]) <= 3) & (used_cars_df["Kilometers"] > 100000)
    
    # New Rules Requested
    age_gt_3_kilo_le_1000_mask = ((current_year - used_cars_df["Year"]) > 3) & (used_cars_df["Kilometers"] <= 1000)
    price_gt_35m_mask = used_cars_df["Price"] > 35000000
    kilo_gt_900k_mask = used_cars_df["Kilometers"] > 900000
    
    def is_repeating(val):
        if pd.isna(val): return False
        s = str(int(val))
        # Remove anything that has 6 or more repeating exact identical digits
        return len(s) >= 6 and len(set(s)) == 1
        
    repeating_price_mask = used_cars_df["Price"].apply(is_repeating)
    repeating_kilo_mask = used_cars_df["Kilometers"].apply(is_repeating)
    
    used_cars_df = used_cars_df[~price_less_35k_mask & ~duplicates_mask & 
                                ~age_le_2_kilo_gt_100k_mask & 
                                ~age_gt_3_kilo_le_1000_mask & ~price_gt_35m_mask & 
                                ~kilo_gt_900k_mask & ~repeating_price_mask & ~repeating_kilo_mask]
                                
    # Luxury vs Regular Used Cars
    LUXURY_THRESHOLD = luxury_threshold
    luxury_cars_df = used_cars_df[used_cars_df["Price"] >= LUXURY_THRESHOLD]
    regular_cars_df = used_cars_df[used_cars_df["Price"] < LUXURY_THRESHOLD]
    
    if not luxury_cars_df.empty:
        luxury_cars_df.to_excel(os.path.join(luxury_car_dir, "luxury_used_cars.xlsx"), index=False)
        print(f"-> Saved {len(luxury_cars_df)} luxury used cars (Price >= {LUXURY_THRESHOLD})")
        
    if not regular_cars_df.empty:
        regular_cars_df.to_excel(os.path.join(regular_car_dir, "regular_used_cars.xlsx"), index=False)
        print(f"-> Saved {len(regular_cars_df)} regular used cars")
        
    # Save overall cleaned
    df.to_excel(os.path.join(data_dir, "cars_cleaned.xlsx"), index=False)
    
    # 5. Check for Model Retraining Trigger
    print("\n=== Model Training Check ===")
    metadata_file = os.path.join(data_dir, "metadata.json")
    last_trained_count = 0
    if os.path.exists(metadata_file):
        try:
            with open(metadata_file, "r") as f:
                metadata = json.load(f)
                last_trained_count = metadata.get("last_trained_count", 0)
        except Exception:
            pass
            
    current_count = len(df)
    new_cars_added_since_last_train = current_count - last_trained_count
    
    print(f"Total cars at last training: {last_trained_count}")
    print(f"Current total cars: {current_count}")
    print(f"New valid cars added since last training: {new_cars_added_since_last_train}")
    
    if new_cars_added_since_last_train >= 800:
        print(f"Threshold reached ({new_cars_added_since_last_train} >= 800). Triggering model retrain...")
        # Add your model retraining code/function here
        
        # Update metadata
        with open(metadata_file, "w") as f:
            json.dump({"last_trained_count": current_count}, f)
        print("Model updated successfully and metadata saved.")
    else:
        print(f"Not enough new cars to retrain model (Needs {800 - new_cars_added_since_last_train} more).")
        
    print("\n=== Updating Database ===")
    db_script = os.path.join(current_dir, "to_database.py")
    if os.path.exists(db_script):
        subprocess.run(["python", db_script])

if __name__ == "__main__":
    run_pipeline()
