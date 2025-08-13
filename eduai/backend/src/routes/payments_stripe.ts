import { Router, Request, Response } from 'express';
import Stripe from 'stripe';
import { ENV } from '../config/env';
import { requireAuth, getCurrentUser, AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Payment } from '../models/Payment';

const router = Router();
const stripe = new Stripe(ENV.STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' });

router.post('/create-checkout-session', requireAuth(), async (req: AuthRequest, res: Response) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email, metadata: { userId: String(user._id) } });
      customerId = customer.id;
      user.stripeCustomerId = customerId;
      await user.save();
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [
        { price: ENV.STRIPE_PRICE_ID, quantity: 1 }
      ],
      success_url: ENV.STRIPE_SUCCESS_URL,
      cancel_url: ENV.STRIPE_CANCEL_URL,
      metadata: { userId: String(user._id) }
    });

    return res.json({ url: session.url });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

router.get('/status', requireAuth(), async (req: AuthRequest, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  return res.json({
    provider: user.subscriptionProvider,
    status: user.subscriptionStatus,
    currentPeriodEnd: user.subscriptionCurrentPeriodEnd
  });
});

router.get('/history', requireAuth(), async (req: AuthRequest, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  const items = await Payment.find({ userId: user._id }).sort({ createdAt: -1 }).limit(50);
  return res.json({ items });
});

export async function stripeWebhookHandler(req: Request, res: Response) {
  const sig = req.headers['stripe-signature'] as string;
  if (!sig) return res.status(400).send('Missing signature');
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent((req as any).body, sig, ENV.STRIPE_WEBHOOK_SECRET);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('Stripe webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        if (userId) {
          const user = await User.findById(userId);
          if (user) {
            user.subscriptionProvider = 'stripe';
            user.subscriptionStatus = 'active';
            if (session.expires_at) {
              user.subscriptionCurrentPeriodEnd = new Date(session.expires_at * 1000);
            }
            await user.save();

            await Payment.create({
              userId: user._id,
              provider: 'stripe',
              type: 'subscription',
              amount: (session.amount_total || 0) / 100,
              currency: session.currency || 'usd',
              status: 'succeeded',
              externalId: session.id
            });
          }
        }
        break;
      }
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = sub.customer as string;
        const user = await User.findOne({ stripeCustomerId: customerId });
        if (user) {
          const status = sub.status;
          user.subscriptionStatus = status === 'active' ? 'active' : status === 'past_due' ? 'past_due' : 'canceled';
          user.subscriptionProvider = 'stripe';
          user.subscriptionCurrentPeriodEnd = new Date((sub.current_period_end || 0) * 1000);
          await user.save();
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Stripe webhook handling error', err);
    return res.status(500).send('Webhook handler failed');
  }

  res.json({ received: true });
}

export default router;