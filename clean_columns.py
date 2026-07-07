import sqlite3
import pandas as pd
import glob
import json
import os

DB_PATH = "d:/project/cars_model/data/cars.db"
SNAPSHOTS_DIR = "d:/project/cars_model/data/snapshots"
COLUMNS_TO_DROP = ["Engine Capacity (CC)", "Body Type"]

# Clean Database
try:
    conn = sqlite3.connect(DB_PATH)
    df = pd.read_sql_query("SELECT * FROM all_cars", conn)
    dropped = False
    for col in COLUMNS_TO_DROP:
        if col in df.columns:
            df = df.drop(columns=[col])
            dropped = True
            
    if dropped:
        df.to_sql("all_cars", conn, if_exists="replace", index=False)
        print("Dropped columns from database successfully.")
    else:
        print("Columns not found in database.")
    conn.close()
except Exception as e:
    print("DB error:", e)

# Clean CSV Snapshots
csv_files = glob.glob(f"{SNAPSHOTS_DIR}/*.csv")
for f in csv_files:
    try:
        df_csv = pd.read_csv(f)
        dropped_csv = False
        for col in COLUMNS_TO_DROP:
            if col in df_csv.columns:
                df_csv = df_csv.drop(columns=[col])
                dropped_csv = True
        if dropped_csv:
            df_csv.to_csv(f, index=False)
            print(f"Dropped columns from {os.path.basename(f)}")
    except Exception as e:
        print(f"Error on {f}: {e}")

# Clean column_metadata.json
META_PATH = "d:/project/cars_model/data/column_metadata.json"
try:
    with open(META_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)
        
    new_meta = {k: v for k, v in meta.items() if k not in COLUMNS_TO_DROP}
    
    with open(META_PATH, "w", encoding="utf-8") as f:
        json.dump(new_meta, f, indent=4)
    print("Cleaned column_metadata.json")
except Exception as e:
    print("Metadata error:", e)

# Clean cleaning_rules.json
RULES_PATH = "d:/project/scraper/cleaning_rules.json"
try:
    with open(RULES_PATH, "r", encoding="utf-8") as f:
        rules = json.load(f)
        
    new_rules = [r for r in rules if r.get("column") not in COLUMNS_TO_DROP]
    
    with open(RULES_PATH, "w", encoding="utf-8") as f:
        json.dump(new_rules, f, indent=4)
    print("Cleaned cleaning_rules.json")
except Exception as e:
    print("Rules error:", e)

print("Cleanup complete.")
