import { Router } from 'express';
import * as leadController from '../controllers/lead.controller';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  adminNotificationsQuerySchema,
  leadIdParamSchema,
} from '../validators/lead.validator';

const router = Router();

router.get(
  '/unread-count',
  leadController.getUnreadNotificationCount
);
router.get(
  '/',
  validateRequest({ query: adminNotificationsQuerySchema }),
  leadController.listAdminNotifications
);
router.patch(
  '/:id/read',
  validateRequest({ params: leadIdParamSchema }),
  leadController.markNotificationAsRead
);

export default router;
