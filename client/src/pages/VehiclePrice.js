import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import CustomDropdown from "../components/CustomDropdown";
import {
    getVehicleOptions,
    getModelsByBrand,
    predictVehiclePrice,
} from "../services/apiService";
import { formatPrice } from "../utils/formatters";
import "../css/vehicle-price.css";
import "../css/normalize.css";

function VehiclePrice() {
    const [selectedValues, setSelectedValues] = useState({
        typeCar: "",
        brand: "",
        model: "",
        engine: "",
        registration: "",
    });
    const [year, setYear] = useState("");
    const [mileage, setMileage] = useState("");
    const [options, setOptions] = useState({
        brands: [],
        fuelTypes: [],
        bodyTypes: [],
        transmissionTypes: [],
        yearRange: null,
    });
    const [models, setModels] = useState([]);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const isModelDisabled = !selectedValues.brand;

    // Handle form field changes
    const handleVehicleFormChange = (field, value) => {
        if (field === "year" || field === "mileage") {
            if (field === "year") setYear(value);
            if (field === "mileage") setMileage(value);
        } else {
            setSelectedValues((prev) => ({
                ...prev,
                [field]: value,
            }));
        }
    };

    // Load options on mount.
    useEffect(() => {
        const loadOptions = async () => {
            try {
                const data = await getVehicleOptions();
                setOptions({
                    brands: data.brands || [],
                    fuelTypes: data.fuelTypes || [],
                    bodyTypes: data.bodyTypes || [],
                    transmissionTypes: data.transmissionTypes || [],
                    yearRange: data.ranges?.year || null,
                });
            } catch (loadError) {
                setError(loadError.message);
            }
        };

        loadOptions();
    }, []);

    // Load models whenever selected brand changes.
    useEffect(() => {
        const selectedBrand = selectedValues.brand;

        if (!selectedBrand) {
            setModels([]);
            return;
        }

        const loadModels = async () => {
            try {
                const data = await getModelsByBrand(selectedBrand);
                setModels(data.models || []);
            } catch (loadError) {
                setModels([]);
                setError(loadError.message);
            }
        };

        loadModels();
    }, [selectedValues.brand]);

    // Handle form submission.
    const handleVehicleSubmit = async () => {
        setError("");
        setResult(null);

        const payload = {
            typeCar: selectedValues.typeCar,
            brand: selectedValues.brand,
            model: selectedValues.model,
            year: Number(year),
            kilometers: selectedValues.typeCar === "New Car" ? 0 : Number(mileage),
            fuelType: selectedValues.engine || "Petrol",
            transmissionType: selectedValues.registration || "Automatic",
            engineCapacityCc: 1600,
            bodyType: "Sedan",
        };

        // Validation
        const missingFields = [];
        if (!payload.brand) missingFields.push("brand");
        if (!payload.model) missingFields.push("model");
        if (!year) missingFields.push("year");
        if (selectedValues.typeCar !== "New Car" && !mileage) missingFields.push("mileage");

        if (missingFields.length > 0) {
            setError(`Please complete: ${missingFields.join(", ")}`);
            return;
        }

        try {
            setLoading(true);
            const prediction = await predictVehiclePrice(payload);
            setResult(prediction);
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setLoading(false);
        }
    };

    let maxYear = new Date().getFullYear() + 1;
    let minYear = 1950;

    if (selectedValues.typeCar === "New Car") {
        minYear = 1953;
        maxYear = 2026;
    } else if (selectedValues.typeCar === "Used Car") {
        minYear = 1990;
        maxYear = 2026;
    } else {
        maxYear = options.yearRange?.max || new Date().getFullYear() + 1;
        minYear = options.yearRange?.min || Math.max(1950, maxYear - 50);
    }

    const yearOptions = Array.from({ length: maxYear - minYear + 1 }, (_, i) => (maxYear - i).toString());

    return (
        <>
            <Navbar />

            {/* Vehicle Price Section */}
            <section className="hero vehicle-price">
                <div className="container vehicle-container">
                    {/* Form */}
                    <div className="vehicle-form">
                        <h1>Vehicle Value</h1>

                        <div className="form-grid">
                            <div style={{ gridColumn: '1 / -1', width: '100%', maxWidth: '350px', margin: '0 auto' }}>
                                <CustomDropdown
                                    options={["New Car", "Used Car"]}
                                    value={selectedValues.typeCar}
                                    placeholder="Type Car"
                                    onChange={(value) => handleVehicleFormChange("typeCar", value)}
                                />
                            </div>

                            <CustomDropdown
                                options={options.brands}
                                value={selectedValues.brand}
                                placeholder="Car's Brand"
                                onChange={(value) => {
                                    handleVehicleFormChange("brand", value);
                                    handleVehicleFormChange("model", "");
                                }}
                            />

                            <CustomDropdown
                                options={models}
                                value={selectedValues.model}
                                placeholder="Car's Model"
                                disabled={isModelDisabled}
                                onChange={(value) =>
                                    handleVehicleFormChange("model", value)
                                }
                            />

                            <CustomDropdown
                                options={yearOptions}
                                value={year}
                                placeholder="Year"
                                onChange={(value) => handleVehicleFormChange("year", value)}
                            />

                            <input
                                type="text"
                                placeholder="Mileage"
                                lang="en"
                                dir="ltr"
                                value={selectedValues.typeCar === "New Car" ? "" : mileage}
                                disabled={selectedValues.typeCar === "New Car"}
                                title={selectedValues.typeCar === "New Car" ? "Mileage is not applicable for new cars" : ""}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === "" || !isNaN(value)) {
                                        handleVehicleFormChange("mileage", value);
                                    }
                                }}
                                style={{
                                    WebkitAppearance: "none",
                                    MozAppearance: "textfield",
                                    appearance: "textfield",
                                    margin: 0,
                                    cursor: selectedValues.typeCar === "New Car" ? "not-allowed" : "text",
                                    opacity: selectedValues.typeCar === "New Car" ? 0.6 : 1
                                }}
                            />

                            <CustomDropdown
                                options={options.fuelTypes}
                                value={selectedValues.engine}
                                placeholder="Engine Type"
                                onChange={(value) => handleVehicleFormChange("engine", value)}
                            />

                            <CustomDropdown
                                options={options.transmissionTypes}
                                value={selectedValues.registration}
                                placeholder="Transmission"
                                onChange={(value) => handleVehicleFormChange("registration", value)}
                            />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '1rem' }}>
                            <button
                                className="btn submit-btn"
                                onClick={handleVehicleSubmit}
                                style={{ width: 'auto', minWidth: '150px' }}
                            >
                                Submit
                            </button>
                        </div>
                    </div>

                    {/* Vertical Divider */}
                    <hr className="vertical-divider" />

                    {/* Result */}
                    <div className="vehicle-result">
                        <h2>Estimated Value</h2>
                        <div className="price-box">
                            {loading
                                ? "Calculating..."
                                : result
                                  ? `${formatPrice(result.estimatedPriceEgp)} EGP`
                                  : "-------"}
                        </div>
                        {result && (
                            <p style={{ marginTop: "10px", fontSize: "14px", color: "#333" }}>
                                Confidence: {result.confidence}% | Position: {result.marketPosition}
                            </p>
                        )}
                        {error && <p style={{ color: "#b00020", marginTop: "20px" }}>{error}</p>}
                    </div>
                </div>
            </section>

            <Footer />
        </>
    );
}

export default VehiclePrice;
