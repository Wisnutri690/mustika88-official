import { Router } from 'express';
import publicVehicleRouter from './publicVehicle.route';

const publicRouter = Router();

publicRouter.use('/vehicles', publicVehicleRouter);

// Sub-routes Public lainnya (/settings, /marketing, /leads) akan ditambahkan pada Workstream 2D.

export default publicRouter;
