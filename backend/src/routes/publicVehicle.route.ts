import { Router } from 'express';
import * as vehicleController from '../controllers/vehicle.controller';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  publicVehicleParamSchema,
  publicVehicleQuerySchema,
} from '../validators/vehicle.validator';

const router = Router();

router.get(
  '/',
  validateRequest({ query: publicVehicleQuerySchema }),
  vehicleController.listPublicVehicles
);
router.get(
  '/:idOrSlug',
  validateRequest({ params: publicVehicleParamSchema }),
  vehicleController.getPublicVehicleByIdOrSlug
);

export default router;
