import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createApiServer } from '../src/api';
import { getOrder, openDatabase, seedDatabase } from '../src/db';
import orderData from '../../src/data/order.json';
import type { Order } from '../../src/domain/types';
import type { Server } from 'node:http';

const order = orderData as Order;
let database: DatabaseSync;
let server: Server;
let baseUrl = '';

beforeEach(async () => {
  database = openDatabase(':memory:');
  seedDatabase(database, order);
  server = createApiServer(
    database,
    fileURLToPath(new URL('../../public/invoice-demo.pdf', import.meta.url)),
  );
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No test server address');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterEach(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  database.close();
});

describe('Plazma REST API', () => {
  it('reports health and serves the seeded order', async () => {
    const health = await fetch(`${baseUrl}/health`);
    expect(health.status).toBe(200);
    expect(health.headers.get('access-control-allow-origin')).toBe('*');
    expect(await health.json()).toMatchObject({ status: 'ok', storage: 'sqlite' });

    const response = await fetch(`${baseUrl}/api/orders/853933`);
    const body = (await response.json()) as { order: Order; events: unknown[] };
    expect(response.status).toBe(200);
    expect(body.order.number).toBe('853933');
    expect(body.order.items).toHaveLength(10);
    expect(body.order.totalKopecks).toBe(13178600);
    expect(body.events.length).toBeGreaterThanOrEqual(2);
  });

  it('serves the real training PDF with the correct content type', async () => {
    const response = await fetch(`${baseUrl}/api/orders/853933/invoice`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('%PDF');
  });

  it('rejects matching approval without a server-side ready state', async () => {
    const rejected = await fetch(`${baseUrl}/api/orders/853933/approve`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor: 'qa' }),
    });
    expect(rejected.status).toBe(409);
    expect(await rejected.json()).toMatchObject({ error: 'ORDER_NOT_READY_FOR_APPROVAL' });
  });

  it('approves the database ready state and blocks repeat approval', async () => {
    database
      .prepare("UPDATE orders SET processing_status = 'ready_for_approval' WHERE number = ?")
      .run('853933');
    const approved = await fetch(`${baseUrl}/api/orders/853933/approve`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor: 'qa' }),
    });
    const body = (await approved.json()) as { order: Order; event: { eventKey: string } };
    expect(approved.status).toBe(200);
    expect(body.order.number).toBe('853933');
    expect(body.event.eventKey).toBe('approved');
    expect(
      database
        .prepare('SELECT processing_status, payment_status FROM orders WHERE number = ?')
        .get('853933'),
    ).toEqual({ processing_status: 'ready_for_approval', payment_status: 'unpaid' });

    const repeat = await fetch(`${baseUrl}/api/orders/853933/approve`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor: 'qa' }),
    });
    expect(repeat.status).toBe(409);
    expect(await repeat.json()).toMatchObject({ error: 'ALREADY_APPROVED' });
    expect(
      (
        database
          .prepare("SELECT COUNT(*) AS count FROM order_events WHERE event_key = 'approved'")
          .get() as { count: number }
      ).count,
    ).toBe(1);
  });

  it('returns a safe not found response', async () => {
    const response = await fetch(`${baseUrl}/api/orders/999999`);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: 'ORDER_NOT_FOUND' });
  });

  it('returns a safe 400 for invalid URL encoding', async () => {
    const response = await fetch(`${baseUrl}/api/orders/%E0%A4%A`);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'INVALID_URL' });
  });

  it('supports an explicit CORS allowlist', async () => {
    const previousOrigin = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = 'https://trusted.example';
    try {
      const allowed = await fetch(`${baseUrl}/health`, {
        headers: { Origin: 'https://trusted.example' },
      });
      const rejected = await fetch(`${baseUrl}/health`, {
        headers: { Origin: 'https://untrusted.example' },
      });
      expect(allowed.headers.get('access-control-allow-origin')).toBe('https://trusted.example');
      expect(rejected.headers.get('access-control-allow-origin')).toBeNull();
    } finally {
      if (previousOrigin === undefined) delete process.env.CORS_ORIGIN;
      else process.env.CORS_ORIGIN = previousOrigin;
    }
  });

  it('creates parent folders for a fresh file database', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'plazma-db-'));
    const dbPath = path.join(root, 'nested', 'plazma.sqlite');
    try {
      const fileDatabase = openDatabase(dbPath);
      expect(fileDatabase).toBeDefined();
      fileDatabase.close();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('migrates legacy SQLite columns and backfills shipping waves', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'plazma-legacy-'));
    const dbPath = path.join(root, 'legacy.sqlite');
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE orders (
        number TEXT PRIMARY KEY, processing_status TEXT NOT NULL, payment_status TEXT NOT NULL,
        processed_count INTEGER NOT NULL, total_count INTEGER NOT NULL, total_kopecks INTEGER NOT NULL,
        currency TEXT NOT NULL, payer_json TEXT NOT NULL, processing_note TEXT NOT NULL
      );
      CREATE TABLE order_items (
        id INTEGER NOT NULL, order_number TEXT NOT NULL, client_name TEXT NOT NULL,
        supplier_name TEXT, supplier_sku TEXT, quantity INTEGER NOT NULL, unit TEXT NOT NULL,
        unit_price_kopecks INTEGER, line_total_kopecks INTEGER, shipping_eta TEXT, status TEXT NOT NULL,
        PRIMARY KEY (order_number, id)
      );
      CREATE TABLE invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT, order_number TEXT NOT NULL, version INTEGER NOT NULL,
        number TEXT NOT NULL, filename TEXT NOT NULL, is_training INTEGER NOT NULL, note TEXT NOT NULL
      );
      CREATE TABLE order_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT, order_number TEXT NOT NULL, event_key TEXT NOT NULL,
        detail TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO orders VALUES ('legacy', 'matching', 'unpaid', 1, 2, 1000, 'RUB', '{}', 'note');
      INSERT INTO order_items VALUES (1, 'legacy', 'Труба', 'Поставщик', 'SKU', 1, 'шт.', 1000, 1000, '2-3 рабочих дня после оплаты', 'matched');
      INSERT INTO invoices (order_number, version, number, filename, is_training, note)
        VALUES ('legacy', 1, 'DEMO-LEGACY', 'invoice-demo.pdf', 1, 'Учебный');
    `);
    legacy.close();
    try {
      const migrated = openDatabase(dbPath);
      const migratedOrder = getOrder(migrated, 'legacy');
      expect(migratedOrder?.paidKopecks).toBe(0);
      expect(Number.isNaN(migratedOrder?.paidKopecks)).toBe(false);
      expect(migratedOrder?.items[0].shippingWave).toBe('2-3');
      migrated.close();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
