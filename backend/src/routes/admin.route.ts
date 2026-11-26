import { Router } from 'express';
import adminVehicleRouter from './adminVehicle.route';

const adminRouter = Router();

adminRouter.use('/vehicles', adminVehicleRouter);

// Sub-routes Admin lainnya (Sales, Notifications, Marketing, Settings, Dashboard)
// akan dimount pada Workstream 2C dan 2D.
// Seluruh route di bawah /api/admin sudah dilindungi requireAdminAuth dan requireCsrfForMutations pada app.ts.

export default adminRouter;
