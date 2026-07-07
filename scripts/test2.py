import sys
sys.path.append("d:/project/cars_model/used_car")
import predict
print(predict.predict_car_price("Porsche", "Cayenne", 2020, "Gasoline", "Automatic", 50000))
