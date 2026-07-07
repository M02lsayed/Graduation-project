import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Recommended from "./pages/Recommended";
import VehiclePrice from "./pages/VehiclePrice";
import AdminLayout from "./pages/AdminLayout";
import AdminOverview from "./pages/AdminOverview";
import DatasetManagement from "./pages/DatasetManagement";
import CleaningCenter from "./pages/CleaningCenter";
import ScraperManagement from "./pages/ScraperManagement";
import DataPipeline from "./pages/DataPipeline";
import FeatureEngineering from "./pages/FeatureEngineering";
import ModelCenter from "./pages/ModelCenter";
import DatabaseManagement from "./pages/DatabaseManagement";
import VersionControl from "./pages/VersionControl";
import TasksCenter from "./pages/TasksCenter";
import AnalyticsCenter from "./pages/AnalyticsCenter";

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/recommended" element={<Recommended />} />
                <Route path="/vehicle-price" element={<VehiclePrice />} />
                
                <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminOverview />} />
                    <Route path="dataset" element={<DatasetManagement />} />
                    <Route path="cleaning" element={<CleaningCenter />} />
                    <Route path="scraper" element={<ScraperManagement />} />
                    <Route path="pipeline" element={<DataPipeline />} />
                    <Route path="features" element={<FeatureEngineering />} />
                    <Route path="model" element={<ModelCenter />} />
                    <Route path="database" element={<DatabaseManagement />} />
                    <Route path="versions" element={<VersionControl />} />
                    <Route path="tasks" element={<TasksCenter />} />
                    <Route path="analytics" element={<AnalyticsCenter />} />
                    <Route path="*" element={<div style={{color: 'white'}}>Module under construction...</div>} />
                </Route>
            </Routes>
        </Router>
    );
}

export default App;
