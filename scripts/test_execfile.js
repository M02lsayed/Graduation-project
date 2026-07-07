const { execFile } = require('child_process');
const path = require('path');
const PYTHON_EXECUTABLE = path.join(__dirname, '..', '.venv', 'Scripts', 'python.exe');
const ADAPTER_SCRIPT = path.join(__dirname, '..', 'cars_model', 'api_adapter.py');
const payload = { typeCar: 'Used Car', brand: 'Hyundai', model: 'Elantra' };

execFile(PYTHON_EXECUTABLE, [ADAPTER_SCRIPT, 'predict', JSON.stringify(payload)], (error, stdout, stderr) => {
  console.log('ERROR:', error ? error.message : 'null');
  console.log('STDOUT:', stdout);
  console.log('STDERR:', stderr);
});
