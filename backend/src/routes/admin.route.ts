import { Router } from 'express';

const adminRouter = Router();

// Sub-routes Admin (Vehicles, Media, Sales, Notifications, Marketing, Settings, Dashboard)
// akan dimount pada Workstream 2B, 2C, dan 2D.
// Seluruh route di bawah /api/admin sudah dilindungi requireAdminAuth dan requireCsrfForMutations pada app.ts.

export default adminRouter;
