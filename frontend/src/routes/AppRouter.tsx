import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedAdminRoute } from '../components/auth/ProtectedAdminRoute';
import { AuthProvider } from '../contexts/AuthContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminPlaceholderPage } from '../pages/admin/AdminPlaceholderPage';
import { DashboardOverviewPage } from '../pages/admin/DashboardOverviewPage';
import { HomePage } from '../pages/public/HomePage';
import { LoginPage } from '../pages/public/LoginPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
          </Route>

          <Route element={<ProtectedAdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardOverviewPage />} />
              <Route
                path="vehicles"
                element={
                  <AdminPlaceholderPage
                    title="Vehicle Management"
                    routePath="/admin/vehicles"
                    description="CRUD kendaraan, manajemen status (DRAFT, AVAILABLE, BOOKING, SOLD), dan arsip unit (Workstream 3B)."
                  />
                }
              />
              <Route
                path="media"
                element={
                  <AdminPlaceholderPage
                    title="Vehicle Media Management"
                    routePath="/admin/media"
                    description="Upload foto multi-angle, reorder, primary image, dan manajemen video kendaraan (Workstream 3B)."
                  />
                }
              />
              <Route
                path="sales"
                element={
                  <AdminPlaceholderPage
                    title="Sales Monitoring"
                    routePath="/admin/sales"
                    description="Dual price tracking (Catalog Price vs Actual Selling Price) dan snapshot transaksi (Workstream 3C)."
                  />
                }
              />
              <Route
                path="notifications"
                element={
                  <AdminPlaceholderPage
                    title="Customer Notification Log"
                    routePath="/admin/notifications"
                    description="Monitoring metadata aktivitas lead WhatsApp resmi perusahaan tanpa isi percakapan (Workstream 3C)."
                  />
                }
              />
              <Route
                path="marketing"
                element={
                  <AdminPlaceholderPage
                    title="Marketing Management"
                    routePath="/admin/marketing"
                    description="Manajemen profil marketing, status kehadiran (ACTIVE/OFFLINE/ON_LEAVE), dan performa (Workstream 3C)."
                  />
                }
              />
              <Route
                path="settings"
                element={
                  <AdminPlaceholderPage
                    title="Website Settings"
                    routePath="/admin/settings"
                    description="Pengaturan informasi showroom, nomor WhatsApp resmi, lokasi Google Maps, dan jam operasional (Workstream 3C)."
                  />
                }
              />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
