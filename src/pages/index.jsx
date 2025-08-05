import Layout from "./Layout.jsx";

import Dashboard from "./Dashboard";

import Customers from "./Customers";

import Appointments from "./Appointments";

import Services from "./Services";

import Employees from "./Employees";

import Rooms from "./Rooms";

import Financial from "./Financial";

import Reports from "./Reports";

import CustomerPackages from "./CustomerPackages";

import Settings from "./Settings";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Dashboard: Dashboard,
    
    Customers: Customers,
    
    Appointments: Appointments,
    
    Services: Services,
    
    Employees: Employees,
    
    Rooms: Rooms,
    
    Financial: Financial,
    
    Reports: Reports,
    
    CustomerPackages: CustomerPackages,
    
    Settings: Settings,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Dashboard />} />
                
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/Customers" element={<Customers />} />
                
                <Route path="/Appointments" element={<Appointments />} />
                
                <Route path="/Services" element={<Services />} />
                
                <Route path="/Employees" element={<Employees />} />
                
                <Route path="/Rooms" element={<Rooms />} />
                
                <Route path="/Financial" element={<Financial />} />
                
                <Route path="/Reports" element={<Reports />} />
                
                <Route path="/CustomerPackages" element={<CustomerPackages />} />
                
                <Route path="/Settings" element={<Settings />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}