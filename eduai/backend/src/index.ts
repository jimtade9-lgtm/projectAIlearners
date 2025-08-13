import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import bodyParser from 'body-parser';

import { ENV } from './config/env';
import { connectToDatabase } from './db/mongoose';
import authRoutes from './routes/auth';
import aiRoutes from './routes/ai';
import stripeRoutes, { stripeWebhookHandler } from './routes/payments_stripe';
import paypalRoutes from './routes/payments_paypal';
import userRoutes from './routes/user';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

async function bootstrap() {
  await connectToDatabase();

  const app = express();

  app.use(helmet());
  app.use(cors({ origin: ENV.FRONTEND_URL }));
  app.use(morgan('dev'));

  // Stripe webhook needs raw body
  app.post('/api/payments/stripe/webhook', bodyParser.raw({ type: 'application/json' }), stripeWebhookHandler);

  // JSON parser for the rest
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.use('/api/auth', authRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/payments/stripe', stripeRoutes);
  app.use('/api/payments/paypal', paypalRoutes);
  app.use('/api/user', userRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.listen(ENV.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server running on port ${ENV.PORT}`);
  });
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to bootstrap server', err);
  process.exit(1);
});