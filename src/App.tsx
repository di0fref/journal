import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "@/pages/HomePage";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import HorsesPage from "@/pages/HorsesPage";
import HorseDetailPage from "@/pages/HorseDetailPage";
import JournalPage from "@/pages/JournalPage";
import CategoriesPage from "@/pages/CategoriesPage";
import { VaccinationsPage } from "@/pages/VaccinationsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { AdminSettingsPage } from "@/pages/AdminSettingsPage";
import { UsersPage } from "@/pages/UsersPage";
import { StatisticsPage } from "@/pages/StatisticsPage";
import DeliveriesPage from "@/pages/DeliveriesPage";
import BalesPage from "@/pages/BalesPage";
import HayAnalyticsPage from "@/pages/HayAnalyticsPage";
import SuppliersPage from "@/pages/SuppliersPage";
import NotFoundPage from "@/pages/NotFoundPage";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/horses" 
            element={
              <ProtectedRoute>
                <HorsesPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/horses/:id" 
            element={
              <ProtectedRoute>
                <HorseDetailPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/journal" 
            element={
              <ProtectedRoute>
                <JournalPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/categories" 
            element={
              <ProtectedRoute>
                <CategoriesPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/vaccinations" 
            element={
              <ProtectedRoute>
                <VaccinationsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/settings" 
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/settings" 
            element={
              <ProtectedRoute>
                <AdminSettingsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/users" 
            element={
              <ProtectedRoute>
                <UsersPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/statistics" 
            element={
              <ProtectedRoute>
                <StatisticsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/deliveries" 
            element={
              <ProtectedRoute>
                <DeliveriesPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/deliveries/:deliveryId" 
            element={
              <ProtectedRoute>
                <BalesPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/hay-analytics" 
            element={
              <ProtectedRoute>
                <HayAnalyticsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/suppliers" 
            element={
              <ProtectedRoute>
                <SuppliersPage />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
