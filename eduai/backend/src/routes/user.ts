import { Router } from 'express';
import { requireAuth, getCurrentUser, AuthRequest } from '../middleware/auth';
import { Payment } from '../models/Payment';

const router = Router();

router.get('/profile', requireAuth(), async (req: AuthRequest, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  return res.json({
    id: user._id,
    email: user.email,
    name: user.name,
    subscriptionProvider: user.subscriptionProvider,
    subscriptionStatus: user.subscriptionStatus,
    subscriptionCurrentPeriodEnd: user.subscriptionCurrentPeriodEnd,
    freeTrialRemaining: user.freeTrialRemaining
  });
});

router.get('/payments', requireAuth(), async (req: AuthRequest, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  const items = await Payment.find({ userId: user._id }).sort({ createdAt: -1 }).limit(50);
  return res.json({ items });
});

export default router;