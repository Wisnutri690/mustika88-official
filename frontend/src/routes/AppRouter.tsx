import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { HomePage } from '../pages/public/HomePage';
import { LoginPage } from '../pages/public/LoginPage';
import { AdminPlaceholderPage } from '../pages/admin/AdminPlaceholderPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route path="/admin" element={<AdminLayout />}>
          <Route
            index
            element={
              <AdminPlaceholderPage
                title="Dashboard Overview"
                routePath="/admin"
                description="Monitoring 4 KPI utama, grafik 6 bulan, marketing leaderboard, dan ringkasan transaksi."
              />
            }
          />
          <Route
            path="vehicles"
            element={
              <AdminPlaceholderPage
                title="Vehicle Management"
                routePath="/admin/vehicles"
                description="CRUD kendaraan, manajemen status (DRAFT, AVAILABLE, BOOKING, SOLD), dan arsip unit."
              />
            }
          />
          <Route
            path="media"
            element={
              <AdminPlaceholderPage
                title="Vehicle Media Management"
                routePath="/admin/media"
                description="Upload foto multi-angle, reorder, primary image, dan manajemen video kendaraan."
              />
            }
          />
          <Route
            path="sales"
            element={
              <AdminPlaceholderPage
                title="Sales Monitoring"
                routePath="/admin/sales"
                description="Dual price tracking (Catalog Price vs Actual Selling Price) dan snapshot transaksi."
              />
            }
          />
          <Route
            path="notifications"
            element={
              <AdminPlaceholderPage
                title="Customer Notification Log"
                routePath="/admin/notifications"
                description="Monitoring metadata aktivitas lead WhatsApp resmi perusahaan (tanpa isi percakapan)."
              />
            }
          />
          <Route
            path="marketing"
            element={
              <AdminPlaceholderPage
                title="Marketing Management"
                routePath="/admin/marketing"
                description="Manajemen profil marketing, status kehadiran (ACTIVE/OFFLINE/ON_LEAVE), dan performa."
              />
            }
          />
          <Route
            path="settings"
            element={
              <AdminPlaceholderPage
                title="Website Settings"
                routePath="/admin/settings"
                description="Pengaturan informasi showroom, nomor WhatsApp resmi, lokasi Google Maps, dan jam operasional."
              />
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
