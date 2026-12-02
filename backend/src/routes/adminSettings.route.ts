import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller';
import { uploadWebsiteLogoMiddleware } from '../middlewares/upload.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { updateSettingsBodySchema } from '../validators/settings.validator';

const router = Router();

router.get('/', settingsController.getAdminSettings);
router.put(
  '/',
  validateRequest({ body: updateSettingsBodySchema }),
  settingsController.updateAdminSettings
);
router.post('/logo', uploadWebsiteLogoMiddleware, settingsController.uploadAdminLogo);

export default router;
