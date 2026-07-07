import React, { useEffect, useRef, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Chart, registerables } from "chart.js";
import CustomDropdown from "../components/CustomDropdown";
import { getRecommendationsForPrice, getStatistics, getVehicleOptions } from "../services/apiService";
import { formatPrice, formatPriceShort } from "../utils/formatters";
import "../css/recommended.css";
import "../css/normalize.css";

// Register Chart.js components
Chart.register(...registerables);

function Recommended() {
    const [sliderMin, setSliderMin] = useState(300000);
    const [sliderMax, setSliderMax] = useState(5000000);
    const [sliderStep, setSliderStep] = useState(100000);
    const [carCondition, setCarCondition] = useState("");

    const sliderRef = useRef(null);
    const doughnutChart1Ref = useRef(null);
    const doughnutChart2Ref = useRef(null);
    const barChartRef = useRef(null);
    const chart1Instance = useRef(null);
    const chart2Instance = useRef(null);
    const chart3Instance = useRef(null);
    const [priceRange, setPriceRange] = useState(300000);
    const [recommendations, setRecommendations] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [statsError, setStatsError] = useState("");
    const [options, setOptions] = useState({ brands: [], fuelTypes: [], years: [], ranges: {} });
    const [selectedBrand, setSelectedBrand] = useState("");
    const [selectedFuelType, setSelectedFuelType] = useState("");
    const [selectedYear, setSelectedYear] = useState("");

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalImages, setModalImages] = useState([]);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [selectedCarInfo, setSelectedCarInfo] = useState({ brand: '', model: '', year: '', url: '' });

    const openModal = (car) => {
        const images = car.images ? car.images.filter(img => img) : (car.image ? [car.image] : []);
        if (images.length === 0) {
            images.push("https://via.placeholder.com/600x400?text=No+Image+Available");
        }
        setModalImages(images);
        setSelectedCarInfo({ brand: car.brand, model: car.model, year: car.year, url: car.url });
        setCurrentImageIndex(0);
        setIsModalOpen(true);
    };

    const closeModal = () => setIsModalOpen(false);

    const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % modalImages.length);
    const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + modalImages.length) % modalImages.length);

    const loadData = async (maxPrice, brand, fuelType, year) => {
        if (!maxPrice || maxPrice <= 0) {
            setError("priceRange must be greater than 0");
            return;
        }

        setError("");
        setLoading(true);

        try {
            const recommendationData = await getRecommendationsForPrice(maxPrice, 100);
            const cars = recommendationData.recommendations || [];

            const filteredCars = cars.filter(car =>
                car.priceEgp <= maxPrice &&
                (!brand || car.brand === brand) &&
                (!fuelType || car.fuelType === fuelType) &&
                (!year || String(car.year) === year)
            );

            filteredCars.sort((a, b) => {
                if (b.priceEgp !== a.priceEgp) {
                    return b.priceEgp - a.priceEgp;
                }
                const yearB = b.year || 0;
                const yearA = a.year || 0;
                if (yearB !== yearA) {
                    return yearB - yearA;
                }
                return 0; // Stable sort
            });

            const finalCars = filteredCars.slice(0, 20);


            setRecommendations(finalCars);
        } catch (loadError) {
            setError(loadError.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRecommendedSubmit = () => {
        loadData(priceRange, selectedBrand, selectedFuelType, selectedYear);
    };

    useEffect(() => {
        const slider = sliderRef.current;
        if (!slider) return;

        const progress =
            ((priceRange - sliderMin) / (sliderMax - sliderMin)) * 100;
        slider.style.setProperty("--progress", `${Math.max(0, Math.min(100, progress))}%`);
    }, [priceRange, sliderMin, sliderMax]);

    useEffect(() => {
        getStatistics()
            .then((response) => {
                setStats(response);
            })
            .catch((statsLoadError) => {
                setStatsError(statsLoadError.message);
            });
    }, []);

    useEffect(() => {
        loadData(priceRange, selectedBrand, selectedFuelType, selectedYear);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        getVehicleOptions()
            .then((res) => {
                if (res) {
                    const years = [];
                    if (res.ranges?.year?.min && res.ranges?.year?.max) {
                        for (let y = res.ranges.year.max; y >= res.ranges.year.min; y--) {
                            years.push(y.toString());
                        }
                    }
                    setOptions({ ...res, years });
                }
            })
            .catch(err => console.error("Failed to load options", err));
    }, []);

    useEffect(() => {
        if (!stats) return;

        const fuelDistribution =
            stats?.distributions?.fuelTypes || stats?.engineStats || {};
        const transmissionDistribution =
            stats?.distributions?.transmissionTypes ||
            stats?.transmissionStats ||
            {};
        const brandDistribution =
            stats?.distributions?.brands || stats?.brandStats || {};

        const fuelLabels = Object.keys(fuelDistribution);
        const fuelValues = Object.values(fuelDistribution);
        const transmissionLabels = Object.keys(transmissionDistribution);
        const transmissionValues = Object.values(transmissionDistribution);
        const topBrands = Object.entries(brandDistribution)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);
        const brandLabels = topBrands.map((brand) => brand[0]);
        const brandValues = topBrands.map((brand) => brand[1]);

        if (chart1Instance.current) chart1Instance.current.destroy();
        if (chart2Instance.current) chart2Instance.current.destroy();
        if (chart3Instance.current) chart3Instance.current.destroy();

        // Doughnut Chart 1 Configuration
        const ctx1 = doughnutChart1Ref.current;
        if (ctx1) {
            chart1Instance.current = new Chart(ctx1, {
                type: "doughnut",
                data: {
                    labels: fuelLabels.length > 0 ? fuelLabels : ["No data"],
                    datasets: [
                        {
                            data: fuelValues.length > 0 ? fuelValues : [1],
                            backgroundColor: [
                                "#14B8A6", // Teal
                                "#F97316", // Orange
                                "#3B82F6", // Blue
                                "#EC4899",
                                "#6366F1",
                            ],
                            borderWidth: 0,
                            cutout: "70%",
                            borderRadius: 5,
                            spacing: 2,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            enabled: true,
                            backgroundColor: "rgba(0, 0, 0, 0.8)",
                            padding: 12,
                            cornerRadius: 8,
                        },
                    },
                    animation: {
                        animateRotate: true,
                        animateScale: true,
                        duration: 1000,
                        easing: "easeInOutQuart",
                    },
                },
            });
        }

        // Doughnut Chart 2 Configuration
        const ctx2 = doughnutChart2Ref.current;
        if (ctx2) {
            chart2Instance.current = new Chart(ctx2, {
                type: "doughnut",
                data: {
                    labels:
                        transmissionLabels.length > 0
                            ? transmissionLabels
                            : ["No data"],
                    datasets: [
                        {
                            data:
                                transmissionValues.length > 0
                                    ? transmissionValues
                                    : [1],
                            backgroundColor: [
                                "#EC4899", // Pink
                                "#9CA3AF", // Gray
                                "#14B8A6",
                                "#F97316",
                            ],
                            borderWidth: 0,
                            cutout: "70%",
                            borderRadius: 5,
                            spacing: 2,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            enabled: true,
                            backgroundColor: "rgba(0, 0, 0, 0.8)",
                            padding: 12,
                            cornerRadius: 8,
                        },
                    },
                    animation: {
                        animateRotate: true,
                        animateScale: true,
                        duration: 1000,
                        easing: "easeInOutQuart",
                    },
                },
            });
        }

        // Bar Chart Configuration
        const ctx3 = barChartRef.current;
        if (ctx3) {
            chart3Instance.current = new Chart(ctx3, {
                type: "bar",
                data: {
                    labels: brandLabels.length > 0 ? brandLabels : ["No data"],
                    datasets: [
                        {
                            label: "Brand Distribution",
                            data: brandValues.length > 0 ? brandValues : [0],
                            backgroundColor: "red",
                            borderRadius: 8,
                            borderSkipped: false,
                            barThickness: 30,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            enabled: true,
                            backgroundColor: "rgba(0, 0, 0, 0.8)",
                            padding: 12,
                            cornerRadius: 8,
                            callbacks: {
                                label: function (context) {
                                    return "Count: " + context.parsed.y;
                                },
                            },
                        },
                    },
                    scales: {
                        x: {
                            grid: { display: false },
                            ticks: { color: "#666", font: { size: 12 } },
                            border: { display: false },
                        },
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: "rgba(0, 0, 0, 0.05)",
                                drawBorder: false,
                            },
                            ticks: {
                                color: "#666",
                                font: { size: 12 },
                            },
                            border: { display: false },
                        },
                    },
                    animation: {
                        duration: 1000,
                        easing: "easeInOutQuart",
                    },
                },
            });
        }

        // Cleanup function to destroy charts
        return () => {
            if (chart1Instance.current) chart1Instance.current.destroy();
            if (chart2Instance.current) chart2Instance.current.destroy();
            if (chart3Instance.current) chart3Instance.current.destroy();
        };
    }, [stats]);

    return (
        <>
            <Navbar />

            {/* recommended Section */}
            <section className="recommended-section hero">
                <div className="container recommended-container">
                    {/* Left */}
                    <div className="recommended">
                        <h2>Recommended Car</h2>
                        <div className="recommended-box">
                            {/* Price Range */}
                            <div className="price-range">
                                <span>Select your price range</span>
                                <p>
                                    Selected Price:{" "}
                                    {formatPriceShort(priceRange)} EGP
                                </p>

                                <div className="slider-container">
                                    <span className="min-label">{formatPriceShort(sliderMin)}</span>
                                    <div className="slider-wrapper">
                                        <input
                                            ref={sliderRef}
                                            type="range"
                                            min={sliderMin}
                                            max={sliderMax}
                                            step={sliderStep}
                                            value={priceRange}
                                            onChange={(e) =>
                                                setPriceRange(
                                                    Number(e.target.value),
                                                )
                                            }
                                            id="slider"
                                        />
                                        <div
                                            className="slider-value"
                                            id="slider-Value"
                                        >
                                            {formatPriceShort(priceRange)} EGP
                                        </div>
                                    </div>
                                    <span className="max-label">{formatPriceShort(sliderMax)}</span>
                                </div>
                            </div>

                            {/* Filters Section */}
                            <div className="filters-wrapper">
                                <div className="filters-section">
                                    <div className="filter-dropdown-wrapper">
                                        <CustomDropdown
                                            options={options.brands}
                                            value={selectedBrand}
                                            placeholder="Brand"
                                            onChange={(value) => setSelectedBrand(value)}
                                        />
                                    </div>
                                    <div className="filter-dropdown-wrapper">
                                        <CustomDropdown
                                            options={options.fuelTypes}
                                            value={selectedFuelType}
                                            placeholder="Fuel Type"
                                            onChange={(value) => setSelectedFuelType(value)}
                                        />
                                    </div>
                                    <div className="filter-dropdown-wrapper">
                                        <CustomDropdown
                                            options={options.years}
                                            value={selectedYear}
                                            placeholder="Year"
                                            onChange={(value) => setSelectedYear(value)}
                                        />
                                    </div>
                                    <div className="filter-dropdown-wrapper" style={{ minWidth: "220px" }}>
                                        <CustomDropdown
                                            options={["New Car", "Used Car", "Luxury Car"]}
                                            value={carCondition}
                                            placeholder="Choose the car type"
                                            onChange={(value) => {
                                                setCarCondition(value);

                                                // Dynamic calculation based on DB max price
                                                const dbMin = options.ranges?.price?.min || 50000;
                                                const dbMax = options.ranges?.price?.max || 25000000;

                                                let newMin = dbMin;
                                                let newMax = dbMax;
                                                let newStep = 50000;

                                                if (value === "New Car") {
                                                    newMin = Math.max(500000, dbMin);
                                                    newMax = dbMax;
                                                    newStep = 100000; // Step of 100k
                                                } else if (value === "Used Car") {
                                                    newMin = Math.max(300000, dbMin);
                                                    newMax = Math.min(5000000, dbMax);
                                                    newStep = 50000; // Step of 50k
                                                } else if (value === "Luxury Car") {
                                                    newMin = Math.max(3000000, dbMin);
                                                    newMax = dbMax;
                                                    newStep = 500000; // Step of 500k
                                                }

                                                setSliderMin(newMin);
                                                setSliderMax(newMax);
                                                setSliderStep(newStep);

                                                if (priceRange < newMin) setPriceRange(newMin);
                                                if (priceRange > newMax) setPriceRange(newMax);
                                            }}
                                        />
                                    </div>
                                </div>

                                <button
                                    className="btn submit-btn small filter-submit-btn"
                                    onClick={handleRecommendedSubmit}
                                >
                                    Apply Filters
                                </button>
                            </div>
                            {loading && <p>Loading recommendations...</p>}
                            {error && (
                                <p style={{ color: "#b00020" }}>{error}</p>
                            )}

                            {/* Table */}
                            <h3>Your Recommended Cars</h3>
                            <table className="recommended-table">
                                <thead>
                                    <tr>
                                        <th className="thumbnail-column-header">Photos</th>
                                        <th>Brand</th>
                                        <th>Model</th>
                                        <th>Year</th>
                                        <th>Engine Type</th>
                                        <th>Price</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {recommendations.length === 0 &&
                                        !loading ? (
                                        <tr>
                                            <td colSpan="6">
                                                No recommendations found.
                                            </td>
                                        </tr>
                                    ) : (
                                        recommendations.map((car, index) => {
                                            return (
                                                <tr
                                                    key={`${car.id || car.brand}-${car.model}-${index}`}
                                                >
                                                    <td className="thumbnail-cell">
                                                        <div className="thumbnail-wrapper" onClick={() => openModal(car)}>
                                                            <div className="thumbnail-image-container">
                                                                <img
                                                                    src={car.image || "https://via.placeholder.com/60x60?text=Car"}
                                                                    alt={`${car.brand} ${car.model}`}
                                                                    className="thumbnail-image"
                                                                />
                                                                <div className="thumbnail-overlay">
                                                                    <span>🔍</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>{car.brand}</td>
                                                    <td>{car.model}</td>
                                                    <td>{car.year}</td>
                                                    <td>{car.fuelType}</td>
                                                    <td>
                                                        {formatPrice(
                                                            car.priceEgp,
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    {/* Divider */}
                    <hr />

                    {/* Right */}
                    <div className="statistics">
                        <h2 className="hidden-title">Hidden</h2>
                        <div className="statistics-box">
                            <span className="statistics-title">Statistics Data </span>
                            {!stats && !statsError && <p>Loading...</p>}
                            {statsError && (
                                <p style={{ color: "#b00020" }}>{statsError}</p>
                            )}

                            {/* Doughnut Charts Container */}
                            <div className="doughnut-charts">
                                <div className="chart-wrapper">
                                    <canvas
                                        ref={doughnutChart1Ref}
                                        id="doughnutChart1"
                                    ></canvas>
                                    <div className="chart-center-text">
                                        <span className="percentage">
                                            {stats?.count ?? stats?.total ?? 0}
                                        </span>
                                        <span className="label">Engine Type</span>
                                    </div>
                                </div>
                                <div className="chart-wrapper">
                                    <canvas
                                        ref={doughnutChart2Ref}
                                        id="doughnutChart2"
                                    ></canvas>
                                    <div className="chart-center-text">
                                        <span className="percentage">
                                            {stats?.count ?? stats?.total ?? 0}
                                        </span>
                                        <span className="label">Transmission</span>
                                    </div>
                                </div>
                            </div>

                            {/* Bar Chart Container */}
                            <div className="bar-chart-wrapper">
                                <canvas ref={barChartRef} id="barChart"></canvas>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Image Modal */}
            {isModalOpen && (
                <div className="image-modal-overlay" onClick={closeModal}>
                    <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-image-container">
                            <img src={modalImages[currentImageIndex]} alt="Car view" />
                            {modalImages.length > 1 && (
                                <div className="image-counter">
                                    {currentImageIndex + 1} / {modalImages.length}
                                </div>
                            )}
                            <button className="close-modal-btn" onClick={closeModal}>&times;</button>
                        </div>

                        {modalImages.length > 1 && (
                            <>
                                <button className="modal-nav-btn prev" onClick={prevImage}>&#10094;</button>
                                <button className="modal-nav-btn next" onClick={nextImage}>&#10095;</button>
                            </>
                        )}

                        <div className="modal-info">
                            {modalImages.length > 1 && (
                                <div className="modal-dots">
                                    {modalImages.map((_, idx) => (
                                        <span
                                            key={idx}
                                            className={`modal-dot ${idx === currentImageIndex ? 'active' : ''}`}
                                            onClick={() => setCurrentImageIndex(idx)}
                                        ></span>
                                    ))}
                                </div>
                            )}
                            <h4>{selectedCarInfo.brand} {selectedCarInfo.model} - {selectedCarInfo.year}</h4>
                            <p>Swipe or use arrow keys to navigate</p>
                            {selectedCarInfo.url && (
                                <a 
                                    href={selectedCarInfo.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="source-btn"
                                >
                                    Source
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </>
    );
}

export default Recommended;
