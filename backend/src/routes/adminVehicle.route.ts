import { Router } from 'express';
import * as vehicleController from '../controllers/vehicle.controller';
import * as mediaController from '../controllers/media.controller';
import * as salesController from '../controllers/sales.controller';
import {
  uploadVehicleImagesMiddleware,
  uploadVehicleVideoMiddleware,
} from '../middlewares/upload.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  adminVehicleQuerySchema,
  createVehicleBodySchema,
  updateVehicleBodySchema,
  updateVehicleStatusBodySchema,
  vehicleIdParamSchema,
} from '../validators/vehicle.validator';
import {
  reorderMediaBodySchema,
  updateVideoBodySchema,
  vehicleMediaItemParamSchema,
} from '../validators/media.validator';
import { markSoldBodySchema } from '../validators/sales.validator';

const router = Router();

router.get(
  '/',
  validateRequest({ query: adminVehicleQuerySchema }),
  vehicleController.listAdminVehicles
);
router.get(
  '/:id',
  validateRequest({ params: vehicleIdParamSchema }),
  vehicleController.getAdminVehicleById
);
router.post(
  '/',
  validateRequest({ body: createVehicleBodySchema }),
  vehicleController.createVehicle
);
router.put(
  '/:id',
  validateRequest({ params: vehicleIdParamSchema, body: updateVehicleBodySchema }),
  vehicleController.updateVehicle
);
router.patch(
  '/:id/status',
  validateRequest({ params: vehicleIdParamSchema, body: updateVehicleStatusBodySchema }),
  vehicleController.updateVehicleStatus
);
router.post(
  '/:id/mark-sold',
  validateRequest({ params: vehicleIdParamSchema, body: markSoldBodySchema }),
  salesController.markVehicleAsSold
);
router.delete(
  '/:id',
  validateRequest({ params: vehicleIdParamSchema }),
  vehicleController.deleteOrArchiveVehicle
);

router.post(
  '/:id/media/images',
  validateRequest({ params: vehicleIdParamSchema }),
  uploadVehicleImagesMiddleware,
  mediaController.uploadImages
);
router.patch(
  '/:id/media/reorder',
  validateRequest({ params: vehicleIdParamSchema, body: reorderMediaBodySchema }),
  mediaController.reorderMedia
);
router.patch(
  '/:id/media/:mediaId/primary',
  validateRequest({ params: vehicleMediaItemParamSchema }),
  mediaController.setPrimaryImage
);
router.post(
  '/:id/media/videos',
  validateRequest({ params: vehicleIdParamSchema }),
  uploadVehicleVideoMiddleware,
  mediaController.addVideo
);
router.post(
  '/:id/videos',
  validateRequest({ params: vehicleIdParamSchema }),
  uploadVehicleVideoMiddleware,
  mediaController.addVideo
);
router.patch(
  '/:id/media/:mediaId',
  validateRequest({ params: vehicleMediaItemParamSchema, body: updateVideoBodySchema }),
  mediaController.updateVideo
);
router.delete(
  '/:id/media/:mediaId',
  validateRequest({ params: vehicleMediaItemParamSchema }),
  mediaController.deleteMedia
);

export default router;
