import { Router } from 'express';
import adminVehicleRouter from './adminVehicle.route';
import adminSalesRouter from './adminSales.route';
import adminDashboardRouter from './adminDashboard.route';

const adminRouter = Router();

adminRouter.use('/vehicles', adminVehicleRouter);
adminRouter.use('/sales', adminSalesRouter);
adminRouter.use('/dashboard', adminDashboardRouter);

// Sub-routes Admin lainnya (Notifications, Marketing, Settings) akan dimount pada Workstream 2D.
// Seluruh route di bawah /api/admin sudah dilindungi requireAdminAuth dan requireCsrfForMutations pada app.ts.

export default adminRouter;
