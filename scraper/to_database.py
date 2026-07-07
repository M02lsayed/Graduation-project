import pandas as pd
import sqlite3

import os
def convert_to_sqlite():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    parent_dir = os.path.dirname(current_dir)
    db_name = os.path.join(parent_dir, "data", "cars.db")
    print(f"Creating database: {db_name}...")
    
    # Connect to the SQLite database (it will be created if it doesn't exist)
    conn = sqlite3.connect(db_name)
    
    try:
        # 1. Convert new_cars.xlsx to a table named 'new_cars'
        print("Reading new_cars.xlsx...")
        new_cars_df = pd.read_excel(os.path.join(parent_dir, "new_car", "new_cars.xlsx"))
        print(f"Writing {len(new_cars_df)} records to 'new_cars' table...")
        new_cars_df.to_sql("new_cars", conn, if_exists="replace", index=False)
        
        # 2. Convert used_cars.xlsx to a table named 'used_cars'
        print("Reading used_cars.xlsx...")
        used_cars_df = pd.read_excel(os.path.join(parent_dir, "used_car", "used_cars.xlsx"))
        print(f"Writing {len(used_cars_df)} records to 'used_cars' table...")
        used_cars_df.to_sql("used_cars", conn, if_exists="replace", index=False)
        
        # 3. Convert cars_cleaned.xlsx to a table named 'all_cars' (Optional, but useful)
        print("Reading cars_cleaned.xlsx...")
        all_cars_df = pd.read_excel(os.path.join(parent_dir, "data", "cars_cleaned.xlsx"))
        print(f"Writing {len(all_cars_df)} records to 'all_cars' table...")
        all_cars_df.to_sql("all_cars", conn, if_exists="replace", index=False)
        
        print("Successfully converted files to SQLite database!")
        
    except Exception as e:
        print(f"Error occurred: {e}")
    finally:
        # Close the connection
        conn.close()

if __name__ == "__main__":
    convert_to_sqlite()
