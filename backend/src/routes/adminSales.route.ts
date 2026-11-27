import { Router } from 'express';
import * as salesController from '../controllers/sales.controller';
import { validateRequest } from '../middlewares/validate.middleware';
import { salesIdParamSchema, salesQuerySchema } from '../validators/sales.validator';

const router = Router();

router.get('/', validateRequest({ query: salesQuerySchema }), salesController.listSales);
router.get('/:id', validateRequest({ params: salesIdParamSchema }), salesController.getSaleById);
router.delete('/:id', validateRequest({ params: salesIdParamSchema }), salesController.deleteSale);

export default router;
