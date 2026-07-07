import sqlite3

db_path = 'd:/project/cars_model/data/cars.db'
conn = sqlite3.connect(db_path)
conn.row_factory = sqlite3.Row
c = conn.cursor()

print('--- Normal Used Cars ---')
for row in c.execute('SELECT Brand, Model, Year, Transmission, "Fuel Type", Kilometers, Price FROM used_cars WHERE Price < 1500000 LIMIT 2').fetchall():
    print(dict(row))

print('--- Luxury Used Cars ---')
for row in c.execute('SELECT Brand, Model, Year, Transmission, "Fuel Type", Kilometers, Price FROM used_cars WHERE Price > 4000000 LIMIT 2').fetchall():
    print(dict(row))

print('--- New Cars ---')
for row in c.execute('SELECT Brand, Model, Year, Transmission, "Fuel Type", Price FROM new_cars LIMIT 2').fetchall():
    print(dict(row))
