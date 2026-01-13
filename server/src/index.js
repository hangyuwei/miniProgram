import app from './app.js';
import { env } from './config/env.js';
import { migrateLegacyOrders } from './services/orders.service.js';

migrateLegacyOrders().catch((error) => {
  console.warn('Legacy order migration skipped:', error?.message || error);
});

app.listen(env.port, () => {
  console.log(`Admin server running at http://127.0.0.1:${env.port}`);
});
