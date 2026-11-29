import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Production from './pages/Production.jsx';
import ProductionEntry from './pages/ProductionEntry.jsx';
import Orders from './pages/Orders.jsx';
import Dispatch, { LoadSheetView } from './pages/Dispatch.jsx';
import Returns from './pages/Returns.jsx';
import ReturnEntry from './pages/ReturnEntry.jsx';
import Vehicles from './pages/Vehicles.jsx';
import VehicleEntry from './pages/VehicleEntry.jsx';
import Ledger from './pages/Ledger.jsx';
import Purchases from './pages/Purchases.jsx';
import PurchaseEntry from './pages/PurchaseEntry.jsx';
import Expenses from './pages/Expenses.jsx';
import ExpenseEntry from './pages/ExpenseEntry.jsx';
import Employees from './pages/Employees.jsx';
import EmployeeEntry from './pages/EmployeeEntry.jsx';
import Partners from './pages/Partners.jsx';
import CapitalEntry from './pages/CapitalEntry.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';
import Owner from './pages/Owner.jsx';
import Driver, { DriverPick } from './pages/Driver.jsx';
import NotFound from './pages/NotFound.jsx';
import { useIsMobile } from './hooks.js';

function Home() {
  return useIsMobile() ? <Owner tab="home" /> : <Dashboard />;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="production" element={<Production />} />
          <Route path="production/new" element={<ProductionEntry />} />
          <Route path="orders" element={<Orders />} />
          <Route path="dispatch" element={<Dispatch />} />
          <Route path="dispatch/:id" element={<LoadSheetView />} />
          <Route path="returns" element={<Returns />} />
          <Route path="returns/new" element={<ReturnEntry />} />
          <Route path="vehicles" element={<Vehicles />} />
          <Route path="vehicles/new" element={<VehicleEntry />} />
          <Route path="vehicles/:id" element={<VehicleEntry />} />
          <Route path="ledger" element={<Ledger />} />
          <Route path="purchases" element={<Purchases />} />
          <Route path="purchases/new" element={<PurchaseEntry />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="expenses/new" element={<ExpenseEntry />} />
          <Route path="employees" element={<Employees />} />
          <Route path="employees/new" element={<EmployeeEntry />} />
          <Route path="employees/:id" element={<EmployeeEntry />} />
          <Route path="partners" element={<Partners />} />
          <Route path="partners/entry" element={<CapitalEntry />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="owner" element={<Owner />} />
          <Route path="owner/:tab" element={<Owner />} />
          <Route path="driver" element={<DriverPick />} />
          <Route path="driver/:vid" element={<Driver />} />
          <Route path="driver/:vid/:tab" element={<Driver />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
