import { Router } from 'express';
import * as marketingController from '../controllers/marketing.controller';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  createMarketingBodySchema,
  marketingIdParamSchema,
  updateMarketingBodySchema,
  updateMarketingStatusBodySchema,
} from '../validators/marketing.validator';

const router = Router();

router.get('/', marketingController.listAdminMarketings);
router.post(
  '/',
  validateRequest({ body: createMarketingBodySchema }),
  marketingController.createMarketing
);
router.put(
  '/:id',
  validateRequest({ params: marketingIdParamSchema, body: updateMarketingBodySchema }),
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
