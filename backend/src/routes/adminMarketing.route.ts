import { Router } from 'express';
import * as marketingController from '../controllers/marketing.controller';
import { uploadMarketingPhotoMiddleware } from '../middlewares/upload.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  adminMarketingQuerySchema,
  createMarketingBodySchema,
  marketingIdParamSchema,
  updateMarketingBodySchema,
  updateMarketingStatusBodySchema,
} from '../validators/marketing.validator';

const router = Router();

router.get(
  '/',
  validateRequest({ query: adminMarketingQuerySchema }),
  marketingController.listAdminMarketings
);
router.post(
  '/',
  uploadMarketingPhotoMiddleware,
  validateRequest({ body: createMarketingBodySchema }),
  marketingController.createMarketing
);
router.put(
  '/:id',
  validateRequest({ params: marketingIdParamSchema }),
  uploadMarketingPhotoMiddleware,
  validateRequest({ body: updateMarketingBodySchema }),
  marketingController.updateMarketing
);
router.patch(
  '/:id/status',
  validateRequest({ params: marketingIdParamSchema, body: updateMarketingStatusBodySchema }),
  marketingController.updateMarketingStatus
);
router.delete(
  '/:id',
  validateRequest({ params: marketingIdParamSchema }),
  marketingController.deleteMarketing
);

export default router;
