import { Router } from 'express';
import adminVehicleRouter from './adminVehicle.route';
import adminSalesRouter from './adminSales.route';
import adminDashboardRouter from './adminDashboard.route';
import adminMarketingRouter from './adminMarketing.route';
import adminSettingsRouter from './adminSettings.route';
import adminNotificationRouter from './adminNotification.route';

const adminRouter = Router();

adminRouter.use('/vehicles', adminVehicleRouter);
adminRouter.use('/sales', adminSalesRouter);
adminRouter.use('/dashboard', adminDashboardRouter);
adminRouter.use('/marketings', adminMarketingRouter);
adminRouter.use('/settings', adminSettingsRouter);
adminRouter.use('/notifications', adminNotificationRouter);

// Seluruh route di bawah /api/admin sudah dilindungi requireAdminAuth dan requireCsrfForMutations pada app.ts.

export default adminRouter;
