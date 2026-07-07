import sqlite3
import pandas as pd

conn = sqlite3.connect('d:/project/cars_model/data/cars.db')
c = conn.cursor()

print("New Car:", c.execute("SELECT MIN(Price), MAX(Price) FROM all_cars WHERE Kilometers = 0 AND Price > 0").fetchone())
print("Used Car:", c.execute("SELECT MIN(Price), MAX(Price) FROM all_cars WHERE Kilometers > 0 AND Price > 0").fetchone())
print("Luxury Car:", c.execute("SELECT MIN(Price), MAX(Price) FROM all_cars WHERE Price >= 2000000").fetchone())
conn.close()
