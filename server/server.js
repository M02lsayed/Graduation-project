const express = require("express");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const PYTHON_EXECUTABLE = path.join(__dirname, "..", ".venv", "Scripts", "python.exe");
const ADAPTER_SCRIPT = path.join(__dirname, "..", "cars_model", "api_adapter.py");

const app = express();
const port = Number(process.env.PORT) || 3000;
const DATASET_PATH = path.join(
  __dirname,
  "..",
  "cars_model",
  "car_ads_details_kaggle.csv",
);
const CLIENT_PATH = path.join(__dirname, "..", "client");
const CURRENT_YEAR = new Date().getFullYear();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Basic CORS support for local frontend testing.
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  return next();
});

function parseCsvRow(row) {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < row.length; i += 1) {
    const char = row[i];

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
}

function toNumber(value) {
  if (value === null || value === undefined) return null;
  const cleaned = String(value).replace(/[^\d.-]/g, "");
  if (!cleaned) return null;

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeText(value) {
  return String(value || "").trim();
}

function parseVehicleRecord(raw) {
  const price = toNumber(raw["Price_EGP"]);
  const year = toNumber(raw["Year"]);
  const kilometers = toNumber(raw["Kilometers"]);
  const engineCapacityCc = toNumber(raw["Engine Capacity (CC)"]);
  const age = Number.isFinite(year) ? Math.max(0, CURRENT_YEAR - year) : null;

  return {
    brand: normalizeText(raw.Brand),
    model: normalizeText(raw.Model),
    kilometers,
    year,
    fuelType: normalizeText(raw["Fuel Type"]),
    transmissionType: normalizeText(raw["Transmission Type"]),
    engineCapacityCc,
    bodyType: normalizeText(raw["Body Type"]),
    priceEgp: price,
    carAge: age,
  };
}

function readDataset() {
  const csvContent = fs.readFileSync(DATASET_PATH, "utf8");
  const lines = csvContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) return [];

  const headers = parseCsvRow(lines[0]);
  const records = [];

  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvRow(lines[i]);
    if (values.length !== headers.length) continue;

    const rawRecord = {};
    headers.forEach((header, index) => {
      rawRecord[header] = values[index];
    });

    const parsed = parseVehicleRecord(rawRecord);
    if (!Number.isFinite(parsed.priceEgp)) continue;
    records.push(parsed);
  }

  return records;
}

const vehicles = readDataset();

function uniqueSorted(records, key) {
  return [
    ...new Set(records.map((record) => record[key]).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));
}

function numberRange(records, key) {
  const values = records
    .map((record) => record[key])
    .filter((value) => Number.isFinite(value));
  if (values.length === 0) {
    return { min: null, max: null };
  }

  return {
    min: Math.min(...values),
    max: Math.max(...values),
  };
}

function safeDivide(a, b) {
  return b === 0 ? 0 : a / b;
}

function similarityScore(target, candidate) {
  let score = 0;

  if (target.brand && candidate.brand) {
    score +=
      target.brand.toLowerCase() === candidate.brand.toLowerCase() ? 30 : 0;
  }

  if (target.model && candidate.model) {
    score +=
      target.model.toLowerCase() === candidate.model.toLowerCase() ? 25 : 0;
  }

  if (target.fuelType && candidate.fuelType) {
    score +=
      target.fuelType.toLowerCase() === candidate.fuelType.toLowerCase()
        ? 8
        : 0;
  }

  if (target.transmissionType && candidate.transmissionType) {
    score +=
      target.transmissionType.toLowerCase() ===
        candidate.transmissionType.toLowerCase()
        ? 8
        : 0;
  }

  if (target.bodyType && candidate.bodyType) {
    score +=
      target.bodyType.toLowerCase() === candidate.bodyType.toLowerCase()
        ? 8
        : 0;
  }

  if (Number.isFinite(target.year) && Number.isFinite(candidate.year)) {
    const yearDiff = Math.abs(target.year - candidate.year);
    score += Math.max(0, 10 - yearDiff);
  }

  if (
    Number.isFinite(target.kilometers) &&
    Number.isFinite(candidate.kilometers)
  ) {
    const kmDiffRatio = safeDivide(
      Math.abs(target.kilometers - candidate.kilometers),
      50000,
    );
    score += Math.max(0, 7 - kmDiffRatio);
  }

  if (
    Number.isFinite(target.engineCapacityCc) &&
    Number.isFinite(candidate.engineCapacityCc)
  ) {
    const engineDiffRatio = safeDivide(
      Math.abs(target.engineCapacityCc - candidate.engineCapacityCc),
      300,
    );
    score += Math.max(0, 4 - engineDiffRatio);
  }

  return score;
}

function weightedAverage(values) {
  let numerator = 0;
  let denominator = 0;

  values.forEach(({ value, weight }) => {
    numerator += value * weight;
    denominator += weight;
  });

  return denominator > 0 ? numerator / denominator : null;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function determineMarketPosition(estimatedPrice, referenceMedian) {
  if (!Number.isFinite(referenceMedian) || referenceMedian <= 0) return "fair";

  const ratio = estimatedPrice / referenceMedian;

  if (ratio < 0.9) return "good-deal";
  if (ratio > 1.1) return "overpriced";
  return "fair";
}

function estimateVehiclePrice(normalized) {
  let candidates = vehicles.filter(
    (v) =>
      v.brand.toLowerCase() === normalized.brand.toLowerCase() &&
      v.model.toLowerCase() === normalized.model.toLowerCase(),
  );

  if (candidates.length < 10) {
    candidates = vehicles.filter(
      (v) => v.brand.toLowerCase() === normalized.brand.toLowerCase(),
    );
  }

  if (candidates.length < 10) {
    candidates = vehicles;
  }

  const scored = candidates
    .map((candidate) => ({
      ...candidate,
      similarity: similarityScore(normalized, candidate),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 50);

  const withWeights = scored.map((item) => ({
    value: item.priceEgp,
    weight: Math.max(item.similarity, 1),
  }));

  const estimatedPrice = weightedAverage(withWeights);
  const sortedPrices = scored
    .map((item) => item.priceEgp)
    .sort((a, b) => a - b);
  const medianPrice =
    sortedPrices.length > 0
      ? sortedPrices[Math.floor(sortedPrices.length / 2)]
      : null;
  const confidence = clamp((scored.length / 50) * 100, 20, 98);

  return {
    estimatedPrice,
    medianPrice,
    confidence,
    comparablesUsed: scored.length,
    sampleComparables: scored.slice(0, 5),
    scored,
  };
}

function validatePredictionPayload(payload) {
  const errors = [];
  const normalized = {
    brand: normalizeText(payload.brand),
    model: normalizeText(payload.model),
    year: toNumber(payload.year),
    kilometers: toNumber(payload.kilometers),
    fuelType: normalizeText(payload.fuelType),
    transmissionType: normalizeText(payload.transmissionType),
    engineCapacityCc: toNumber(payload.engineCapacityCc),
    bodyType: normalizeText(payload.bodyType),
  };

  if (!normalized.brand) errors.push("brand is required");
  if (!normalized.model) errors.push("model is required");

  if (
    !Number.isFinite(normalized.year) ||
    normalized.year < 1950 ||
    normalized.year > CURRENT_YEAR + 1
  ) {
    errors.push(
      `year must be a valid number between 1950 and ${CURRENT_YEAR + 1}`,
    );
  }

  if (!Number.isFinite(normalized.kilometers) || normalized.kilometers < 0) {
    errors.push("kilometers must be a non-negative number");
  }

  if (!normalized.fuelType) errors.push("fuelType is required");
  if (!normalized.transmissionType) errors.push("transmissionType is required");

  if (
    !Number.isFinite(normalized.engineCapacityCc) ||
    normalized.engineCapacityCc <= 0
  ) {
    errors.push("engineCapacityCc must be a positive number");
  }

  if (!normalized.bodyType) errors.push("bodyType is required");

  return { errors, normalized };
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    datasetSize: vehicles.length,
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/meta/options", (req, res) => {
  execFile(PYTHON_EXECUTABLE, [ADAPTER_SCRIPT, "get_options"], (error, stdout, stderr) => {
    if (error) {
      console.error("Python Adapter Error:", stderr);
      return res.status(500).json({ error: "Failed to fetch options from Hatla2ee data" });
    }
    try {
      const data = JSON.parse(stdout);
      if (data.error) {
        return res.status(500).json({ error: data.error });
      }
      return res.json(data);
    } catch (e) {
      console.error("Failed to parse options JSON:", stdout);
      return res.status(500).json({ error: "Invalid response from data source" });
    }
  });
});

app.get("/api/meta/models", (req, res) => {
  const brand = normalizeText(req.query.brand);
  if (!brand) {
    return res.status(400).json({ error: "brand query parameter is required" });
  }

  const models = uniqueSorted(
    vehicles.filter((v) => v.brand.toLowerCase() === brand.toLowerCase()),
    "model",
  );

  return res.json({ brand, models });
});

app.post("/api/valuation/predict", (req, res) => {
  const payload = req.body || {};
  
  if (!payload.brand || !payload.model) {
    return res.status(400).json({ error: "Validation failed", details: ["brand and model are required"] });
  }

  execFile(PYTHON_EXECUTABLE, [ADAPTER_SCRIPT, "predict", JSON.stringify(payload)], (error, stdout, stderr) => {
    if (error) {
      console.error("Python Adapter Error:", stderr);
      return res.status(500).json({ error: "Prediction failed" });
    }
    
    try {
      const data = JSON.parse(stdout);
      if (data.error) {
        return res.status(500).json({ error: data.error });
      }
      
      return res.json({
        input: payload,
        estimatedPriceEgp: Math.round(data.estimatedPriceEgp),
        confidence: data.confidence,
        marketPosition: data.marketPosition,
      });
    } catch (e) {
      console.error("Failed to parse prediction JSON:", stdout);
      return res.status(500).json({ error: "Invalid response from ML model" });
    }
  });
});

app.post("/api/valuation/evaluate", (req, res) => {
  const actualPrice = toNumber(req.body.actualPrice);
  const { errors, normalized } = validatePredictionPayload(req.body || {});

  if (!Number.isFinite(actualPrice) || actualPrice < 0) {
    errors.push("actualPrice must be a non-negative number");
  }

  if (errors.length > 0) {
    return res
      .status(400)
      .json({ error: "Validation failed", details: errors });
  }

  const {
    estimatedPrice,
    medianPrice,
    confidence,
    comparablesUsed,
    sampleComparables,
  } = estimateVehiclePrice(normalized);

  if (!Number.isFinite(estimatedPrice)) {
    return res
      .status(500)
      .json({ error: "Unable to estimate price for the provided vehicle" });
  }

  const difference = actualPrice - estimatedPrice;
  const differencePercentage =
    estimatedPrice > 0 ? (difference / estimatedPrice) * 100 : null;
  const marketPosition = determineMarketPosition(actualPrice, medianPrice);

  return res.json({
    input: normalized,
    actualPriceEgp: actualPrice,
    estimatedPriceEgp: Math.round(estimatedPrice),
    confidence: Math.round(confidence),
    differenceEgp: Math.round(difference),
    differencePercentage:
      differencePercentage === null
        ? null
        : Number(differencePercentage.toFixed(2)),
    marketPosition,
    isFairPrice: marketPosition === "fair",
    comparablesUsed,
    sampleComparables,
  });
});

app.get("/api/recommendations/for-price", (req, res) => {
  const targetPrice = toNumber(req.query.price);
  if (!Number.isFinite(targetPrice) || targetPrice < 0) {
    return res
      .status(400)
      .json({ error: "price query parameter must be a non-negative number" });
  }

  const delta =
    Number.isFinite(toNumber(req.query.delta)) && toNumber(req.query.delta) >= 0
      ? toNumber(req.query.delta)
      : Math.max(5000, Math.round(targetPrice * 0.1));
  const minPrice = Math.max(0, targetPrice - delta);
  const maxPrice = targetPrice + delta;
  const limit = clamp(toNumber(req.query.limit) || 20, 1, 100);
  const brand = normalizeText(req.query.brand).toLowerCase();
  const model = normalizeText(req.query.model).toLowerCase();
  const fuelType = normalizeText(req.query.fuelType).toLowerCase();
  const transmissionType = normalizeText(
    req.query.transmissionType,
  ).toLowerCase();
  const bodyType = normalizeText(req.query.bodyType).toLowerCase();

  const filtered = vehicles
    .filter((v) => v.priceEgp >= minPrice && v.priceEgp <= maxPrice)
    .filter((v) => (!brand ? true : v.brand.toLowerCase() === brand))
    .filter((v) => (!model ? true : v.model.toLowerCase() === model))
    .filter((v) => (!fuelType ? true : v.fuelType.toLowerCase() === fuelType))
    .filter((v) =>
      !transmissionType
        ? true
        : v.transmissionType.toLowerCase() === transmissionType,
    )
    .filter((v) => (!bodyType ? true : v.bodyType.toLowerCase() === bodyType))
    .map((v) => ({
      ...v,
      priceDifference: Math.round(v.priceEgp - targetPrice),
      absolutePriceDifference: Math.abs(Math.round(v.priceEgp - targetPrice)),
    }))
    .sort((a, b) => a.absolutePriceDifference - b.absolutePriceDifference)
    .slice(0, limit);

  return res.json({
    targetPrice,
    searchWindow: { minPrice, maxPrice, delta },
    filters: { brand, model, fuelType, transmissionType, bodyType, limit },
    count: filtered.length,
    recommendations: filtered,
  });
});

app.get("/api/recommendations", (req, res) => {
  const minPrice = toNumber(req.query.minPrice) ?? 0;
  const maxPrice = toNumber(req.query.maxPrice) ?? Number.MAX_SAFE_INTEGER;
  const limit = clamp(toNumber(req.query.limit) || 20, 1, 100);
  const brand = normalizeText(req.query.brand).toLowerCase();
  const fuelType = normalizeText(req.query.fuelType).toLowerCase();
  const bodyType = normalizeText(req.query.bodyType).toLowerCase();

  if (minPrice > maxPrice) {
    return res
      .status(400)
      .json({ error: "minPrice cannot be greater than maxPrice" });
  }

  const filtered = vehicles
    .filter((v) => v.priceEgp >= minPrice && v.priceEgp <= maxPrice)
    .filter((v) => (!brand ? true : v.brand.toLowerCase() === brand))
    .filter((v) => (!fuelType ? true : v.fuelType.toLowerCase() === fuelType))
    .filter((v) => (!bodyType ? true : v.bodyType.toLowerCase() === bodyType))
    .sort((a, b) => a.priceEgp - b.priceEgp)
    .slice(0, limit);

  return res.json({
    filters: { minPrice, maxPrice, limit, brand, fuelType, bodyType },
    count: filtered.length,
    recommendations: filtered,
  });
});

app.get("/api/statistics", (req, res) => {
  const minPrice = toNumber(req.query.minPrice) ?? 0;
  const maxPrice = toNumber(req.query.maxPrice) ?? Number.MAX_SAFE_INTEGER;
  const filtered = vehicles.filter(
    (v) => v.priceEgp >= minPrice && v.priceEgp <= maxPrice,
  );

  if (filtered.length === 0) {
    return res.json({
      count: 0,
      message: "No vehicles found for the provided criteria",
      distributions: {
        fuelTypes: {},
        transmissionTypes: {},
        brands: {},
      },
      ranges: {
        priceEgp: { min: null, max: null, average: null },
        year: { min: null, max: null },
      },
    });
  }

  const prices = filtered.map((v) => v.priceEgp);
  const totalPrice = prices.reduce((sum, current) => sum + current, 0);

  const distributions = filtered.reduce(
    (acc, car) => {
      acc.fuelTypes[car.fuelType] = (acc.fuelTypes[car.fuelType] || 0) + 1;
      acc.transmissionTypes[car.transmissionType] =
        (acc.transmissionTypes[car.transmissionType] || 0) + 1;
      acc.brands[car.brand] = (acc.brands[car.brand] || 0) + 1;
      return acc;
    },
    { fuelTypes: {}, transmissionTypes: {}, brands: {} },
  );

  return res.json({
    count: filtered.length,
    distributions,
    ranges: {
      priceEgp: {
        min: Math.min(...prices),
        max: Math.max(...prices),
        average: Math.round(totalPrice / prices.length),
      },
      year: numberRange(filtered, "year"),
    },
  });
});

app.use(express.static(CLIENT_PATH));

app.get("/", (req, res) => {
  res.sendFile(path.join(CLIENT_PATH, "index.html"));
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(port, () => {
  console.log(`Vehicle Valuation API running on http://localhost:${port}`);
});
