import { Router } from 'express';
import axios from 'axios';
import { ENV } from '../config/env';
import { requireAuth, getCurrentUser, AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Payment } from '../models/Payment';

const router = Router();

async function getPayPalAccessToken(): Promise<string> {
  const base = ENV.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  const res = await axios({
    url: `${base}/v1/oauth2/token`,
    method: 'post',
    data: 'grant_type=client_credentials',
    auth: { username: ENV.PAYPAL_CLIENT_ID, password: ENV.PAYPAL_CLIENT_SECRET },
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  return res.data.access_token;
}

router.post('/create-subscription', requireAuth(), async (req: AuthRequest, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const base = ENV.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
    const token = await getPayPalAccessToken();

    const result = await axios.post(
      `${base}/v1/billing/subscriptions`,
      {
        plan_id: ENV.PAYPAL_PLAN_ID,
        application_context: {
          brand_name: 'EduAI',
          user_action: 'SUBSCRIBE_NOW',
          return_url: `${ENV.FRONTEND_URL}/dashboard?paypal=success`,
          cancel_url: `${ENV.FRONTEND_URL}/dashboard?paypal=cancel`
        },
        custom_id: String(user._id)
      },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );

    const approvalLink = (result.data.links || []).find((l: any) => l.rel === 'approve')?.href;
    return res.json({ approvalLink, id: result.data.id });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ error: 'Failed to create PayPal subscription' });
  }
});

router.post('/confirm', requireAuth(), async (req: AuthRequest, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const subscriptionId = (req.body?.subscriptionId || '').toString();
    if (!subscriptionId) return res.status(400).json({ error: 'subscriptionId required' });

    const base = ENV.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
    const token = await getPayPalAccessToken();

    const { data } = await axios.get(`${base}/v1/billing/subscriptions/${subscriptionId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (data.status === 'ACTIVE') {
      user.subscriptionProvider = 'paypal';
      user.subscriptionStatus = 'active';
      user.paypalSubscriptionId = subscriptionId;
      await user.save();

      await Payment.create({
        userId: user._id,
        provider: 'paypal',
        type: 'subscription',
        amount: 0,
        currency: 'usd',
        status: 'succeeded',
        externalId: subscriptionId
      });

      return res.json({ ok: true });
    }

    return res.status(400).json({ error: 'Subscription not active' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ error: 'Failed to confirm PayPal subscription' });
  }
});

router.post('/webhook', async (req, res) => {
  try {
    const event = req.body; // PayPal webhook validation via cert recommended; simplified here
    if (event.event_type === 'BILLING.SUBSCRIPTION.ACTIVATED') {
      const subscriptionId = event.resource?.id;
      const customId = event.resource?.custom_id; // contains userId from create-subscription
      if (subscriptionId && customId) {
        const user = await User.findById(customId);
        if (user) {
          user.subscriptionProvider = 'paypal';
          user.subscriptionStatus = 'active';
          user.paypalSubscriptionId = subscriptionId;
          await user.save();
        }
      }
    }
    if (event.event_type === 'BILLING.SUBSCRIPTION.CANCELLED') {
      const subscriptionId = event.resource?.id;
      const user = await User.findOne({ paypalSubscriptionId: subscriptionId });
      if (user) {
        user.subscriptionStatus = 'canceled';
        await user.save();
      }
    }
    res.json({ received: true });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('PayPal webhook error', err);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

export default router;