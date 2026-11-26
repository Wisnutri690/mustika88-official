import { Router } from 'express';
import { listPublicMarketings } from '../controllers/marketing.controller';

const router = Router();

router.get('/', listPublicMarketings);

export default router;
