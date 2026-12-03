import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ScrollToTop } from '../components/ScrollToTop';
import { ProtectedAdminRoute } from '../components/auth/ProtectedAdminRoute';
import { AuthProvider } from '../contexts/AuthContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { DashboardOverviewPage } from '../pages/admin/DashboardOverviewPage';
import { MarketingManagementPage } from '../pages/admin/MarketingManagementPage';
import { NotificationsLogPage } from '../pages/admin/NotificationsLogPage';
import { SalesMonitoringPage } from '../pages/admin/SalesMonitoringPage';
import { VehicleFormPage } from '../pages/admin/VehicleFormPage';
import { VehicleMediaPage } from '../pages/admin/VehicleMediaPage';
import { VehiclesPage } from '../pages/admin/VehiclesPage';
import { WebsiteSettingsPage } from '../pages/admin/WebsiteSettingsPage';
import { HomePage } from '../pages/public/HomePage';
import { LoginPage } from '../pages/public/LoginPage';
import { PublicCatalogPage } from '../pages/public/PublicCatalogPage';
import { PublicVehicleDetailPage } from '../pages/public/PublicVehicleDetailPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/vehicles" element={<PublicCatalogPage />} />
            <Route path="/vehicles/:idOrSlug" element={<PublicVehicleDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Route>

          <Route element={<ProtectedAdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardOverviewPage />} />
              <Route path="vehicles" element={<VehiclesPage />} />
              <Route path="vehicles/new" element={<VehicleFormPage />} />
              <Route path="vehicles/:id/edit" element={<VehicleFormPage />} />
              <Route path="media" element={<VehicleMediaPage />} />
              <Route path="sales" element={<SalesMonitoringPage />} />
              <Route path="notifications" element={<NotificationsLogPage />} />
              <Route path="marketing" element={<MarketingManagementPage />} />
              <Route path="marketings" element={<Navigate to="/admin/marketing" replace />} />
              <Route path="settings" element={<WebsiteSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
