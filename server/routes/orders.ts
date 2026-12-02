import { Router } from 'express';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAuth } from '../utils/auth.ts';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res) => {
  const orders = await db.listOrdersByUser(req.user!.userId);
  res.json({ orders });
});

export default router;
