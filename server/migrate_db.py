import sqlite3
import os

DB_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "cars_model", "data", "cars.db"))

def migrate():
    print(f"Connecting to {DB_PATH}")
    conn = sqlite3.connect(DB_PATH)
    
    # Enable foreign keys
    conn.execute("PRAGMA foreign_keys = ON;")
    
    cursor = conn.cursor()
    
    print("Creating normalized tables...")
    
    schema = """
    CREATE TABLE IF NOT EXISTS brands (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS models (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        brand_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (brand_id) REFERENCES brands(id),
        UNIQUE(brand_id, name)
    );
    
    CREATE TABLE IF NOT EXISTS cars (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        brand_id INTEGER NOT NULL,
        model_id INTEGER NOT NULL,
        year INTEGER,
        kilometers INTEGER,
        transmission TEXT,
        fuel_type TEXT,
        price NUMERIC,
        vin VARCHAR UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (brand_id) REFERENCES brands(id),
        FOREIGN KEY (model_id) REFERENCES models(id),
        CONSTRAINT CHK_price CHECK (price > 0)
    );
    
    CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        car_id INTEGER NOT NULL,
        predicted_price NUMERIC NOT NULL,
        confidence NUMERIC,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (car_id) REFERENCES cars(id)
    );
    
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        role TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        action TEXT NOT NULL,
        details TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
    
    CREATE TABLE IF NOT EXISTS snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL UNIQUE,
        file_size INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS model_versions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        version_string TEXT NOT NULL UNIQUE,
        accuracy NUMERIC,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS training_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model_id INTEGER NOT NULL,
        snapshot_id INTEGER NOT NULL,
        duration_seconds INTEGER,
        status TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (model_id) REFERENCES model_versions(id),
        FOREIGN KEY (snapshot_id) REFERENCES snapshots(id)
    );
    """
    
    cursor.executescript(schema)
    
    print("Creating indexes...")
    cursor.executescript("""
        CREATE INDEX IF NOT EXISTS idx_cars_brand ON cars(brand_id);
        CREATE INDEX IF NOT EXISTS idx_cars_model ON cars(model_id);
        CREATE INDEX IF NOT EXISTS idx_models_brand ON models(brand_id);
        CREATE INDEX IF NOT EXISTS idx_predictions_car ON predictions(car_id);
        CREATE INDEX IF NOT EXISTS idx_logs_user ON logs(user_id);
    """)
    
    print("Migrating data from all_cars to normalized tables...")
    
    # 1. Migrate Brands
    cursor.execute("INSERT OR IGNORE INTO brands (name) SELECT DISTINCT Brand FROM all_cars WHERE Brand IS NOT NULL;")
    conn.commit()
    
    # Get brand mapping
    cursor.execute("SELECT name, id FROM brands")
    brand_map = dict(cursor.fetchall())
    
    # 2. Migrate Models
    cursor.execute("SELECT DISTINCT Brand, Model FROM all_cars WHERE Brand IS NOT NULL AND Model IS NOT NULL;")
    raw_models = cursor.fetchall()
    
    models_to_insert = []
    for brand_name, model_name in raw_models:
        b_id = brand_map.get(brand_name)
        if b_id:
            models_to_insert.append((b_id, model_name))
            
    cursor.executemany("INSERT OR IGNORE INTO models (brand_id, name) VALUES (?, ?)", models_to_insert)
    conn.commit()
    
    # Get model mapping
    cursor.execute("SELECT b.name, m.name, m.id FROM models m JOIN brands b ON m.brand_id = b.id")
    model_map = {(b, m): m_id for b, m, m_id in cursor.fetchall()}
    
    # 3. Migrate Cars
    # We will just insert 5000 random cars to keep DB lean but demonstrate data, or all if it's fast
    # Let's insert all valid rows
    cursor.execute('SELECT Brand, Model, Year, Kilometers, "Transmission Type", "Fuel Type", Price_EGP FROM all_cars WHERE Brand IS NOT NULL AND Model IS NOT NULL')
    all_cars_data = cursor.fetchall()
    
    cars_to_insert = []
    for row in all_cars_data:
        b_name, m_name, year, km, trans, fuel, price = row
        b_id = brand_map.get(b_name)
        m_id = model_map.get((b_name, m_name))
        
        if b_id and m_id:
            cars_to_insert.append((b_id, m_id, year, km, trans, fuel, price))
            
    # clear cars table before inserting to prevent duplication on multiple runs
    cursor.execute("DELETE FROM cars")
    cursor.executemany("INSERT INTO cars (brand_id, model_id, year, kilometers, transmission, fuel_type, price) VALUES (?, ?, ?, ?, ?, ?, ?)", cars_to_insert)
    conn.commit()
    
    # Add some dummy predictions
    print("Generating some dummy predictions...")
    cursor.execute("DELETE FROM predictions")
    cursor.execute("INSERT INTO predictions (car_id, predicted_price, confidence) SELECT id, price * 1.05, 85.5 FROM cars LIMIT 1000")
    conn.commit()
    
    # Add a dummy user
    cursor.execute("INSERT OR IGNORE INTO users (username, email, role) VALUES ('admin', 'admin@example.com', 'admin')")
    
    conn.commit()
    print("Migration complete!")
    conn.close()

if __name__ == "__main__":
    migrate()
