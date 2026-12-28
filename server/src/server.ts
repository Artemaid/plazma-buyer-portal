import path from 'node:path';
import { readFileSync } from 'node:fs';
import { createApiServer } from './api.js';
import { openDatabase, seedDatabase } from './db.js';
import type { Order } from '../../src/domain/types.js';

const database = openDatabase(
  process.env.DB_PATH ?? path.resolve(process.cwd(), 'server/data/plazma.sqlite'),
);
const orderData = JSON.parse(
  readFileSync(
    process.env.SEED_ORDER_PATH ?? path.resolve(process.cwd(), 'server/data/order.json'),
    'utf8',
  ),
) as Order;
seedDatabase(database, orderData);
const invoicePath =
  process.env.INVOICE_PATH ?? path.resolve(process.cwd(), 'server/data/invoice-demo.pdf');
const staticRoot = process.env.STATIC_ROOT ?? path.resolve(process.cwd(), 'dist');
const server = createApiServer(database, invoicePath, staticRoot);
const port = Number(process.env.PORT ?? 3001);
server.listen(port, '0.0.0.0', () => {
  console.log(`plazma-buyer-portal API listening on http://0.0.0.0:${port}`);
});

function shutdown() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
