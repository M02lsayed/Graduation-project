const { execFile } = require('child_process');
const path = require('path');

const PYTHON_EXECUTABLE = path.join(__dirname, '..', '.venv', 'Scripts', 'python.exe');
const ADAPTER_SCRIPT = path.join(__dirname, '..', 'cars_model', 'api_adapter.py');

const payload1 = {
  typeCar: "New Car",
  brand: "Hyundai",
  model: "Elantra",
  year: 2024,
  fuelType: "Gasoline",
  transmissionType: "Automatic",
  kilometers: 0
};

const payload2 = {
  typeCar: "Used Car",
  brand: "Hyundai",
  model: "Elantra",
  year: 2018,
  fuelType: "Petrol",
  transmissionType: "Automatic",
  kilometers: 100000
};

console.log("Testing with Gasoline (Hatla2ee value):");
execFile(PYTHON_EXECUTABLE, [ADAPTER_SCRIPT, "predict", JSON.stringify(payload1)], (error, stdout, stderr) => {
  console.log("STDOUT1:", stdout);
  console.log("STDERR1:", stderr);
  
  console.log("Testing with Petrol (VehiclePrice.js default):");
  execFile(PYTHON_EXECUTABLE, [ADAPTER_SCRIPT, "predict", JSON.stringify(payload2)], (error, stdout, stderr) => {
    console.log("STDOUT2:", stdout);
    console.log("STDERR2:", stderr);
  });
});
