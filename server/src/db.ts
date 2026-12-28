import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Order, OrderItem } from '../../src/domain/types.js';

export interface OrderEventRecord {
  id: number;
  orderNumber: string;
  eventKey: string;
  detail: string;
  createdAt: string;
}

export interface InvoiceRecord {
  version: number;
  number: string;
  filename: string;
  isTraining: boolean;
  note: string;
}

interface OrderRow {
  number: string;
  processing_status: string;
  payment_status: string;
  processed_count: number;
  total_count: number;
  total_kopecks: number;
  paid_kopecks: number;
  currency: 'RUB';
  payer_json: string;
  processing_note: string;
}

export function openDatabase(dbPath = process.env.DB_PATH ?? ':memory:'): DatabaseSync {
  if (dbPath !== ':memory:') mkdirSync(path.dirname(dbPath), { recursive: true });
  const database = new DatabaseSync(dbPath);
  const schemaPath = path.resolve(process.cwd(), 'server/schema.sql');
  database.exec(readFileSync(schemaPath, 'utf8'));
  const orderColumns = database.prepare('PRAGMA table_info(orders)').all() as Array<{
    name: string;
  }>;
  if (!orderColumns.some((column) => column.name === 'paid_kopecks')) {
    database.exec('ALTER TABLE orders ADD COLUMN paid_kopecks INTEGER NOT NULL DEFAULT 0');
  }
  const itemColumns = database.prepare('PRAGMA table_info(order_items)').all() as Array<{
    name: string;
  }>;
  if (!itemColumns.some((column) => column.name === 'shipping_wave')) {
    database.exec('ALTER TABLE order_items ADD COLUMN shipping_wave TEXT');
  }
  database
    .prepare(
      `UPDATE order_items
       SET shipping_wave = CASE
         WHEN shipping_eta LIKE '2-3%' THEN '2-3'
         WHEN shipping_eta LIKE '5-7%' THEN '5-7'
         ELSE NULL
       END
       WHERE shipping_wave IS NULL`,
    )
    .run();
  return database;
}

export function seedDatabase(database: DatabaseSync, order: Order): void {
  const existing = database.prepare('SELECT COUNT(*) AS count FROM orders').get() as {
    count: number;
  };
  if (existing.count > 0) return;

  const processedLabel = `${order.processedCount} из ${order.totalCount}`;
  const formattedTotal = new Intl.NumberFormat('ru-RU').format(order.totalKopecks / 100);
  database
    .prepare(
      `INSERT INTO orders
    (number, processing_status, payment_status, processed_count, total_count, total_kopecks, paid_kopecks, currency, payer_json, processing_note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      order.number,
      order.processingStatus,
      order.paymentStatus,
      order.processedCount,
      order.totalCount,
      order.totalKopecks,
      order.paidKopecks,
      order.currency,
      JSON.stringify(order.payer),
      order.processingNote,
    );

  const itemStatement = database.prepare(`INSERT INTO order_items
    (id, order_number, client_name, supplier_name, supplier_sku, quantity, unit, unit_price_kopecks, line_total_kopecks, shipping_eta, shipping_wave, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const item of order.items) {
    itemStatement.run(
      item.id,
      order.number,
      item.clientName,
      item.supplierName,
      item.supplierSku,
      item.quantity,
      item.unit,
      item.unitPriceKopecks,
      item.lineTotalKopecks,
      item.shippingEta,
      item.shippingWave,
      item.status,
    );
  }

  database
    .prepare(
      `INSERT INTO invoices (order_number, version, number, filename, is_training, note) VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      order.number,
      1,
      order.invoice.number,
      order.invoice.filename,
      order.invoice.isTraining ? 1 : 0,
      order.invoice.note,
    );
  database
    .prepare(`INSERT INTO order_events (order_number, event_key, detail) VALUES (?, ?, ?)`)
    .run(order.number, 'received', `Заявка №${order.number} принята в систему`);
  database
    .prepare(`INSERT INTO order_events (order_number, event_key, detail) VALUES (?, ?, ?)`)
    .run(order.number, 'matching', `Подобраны ${processedLabel} позиций на ${formattedTotal} ₽`);
}

function mapItem(row: Record<string, unknown>): OrderItem {
  return {
    id: Number(row.id),
    clientName: String(row.client_name),
    supplierName: row.supplier_name === null ? null : String(row.supplier_name),
    supplierSku: row.supplier_sku === null ? null : String(row.supplier_sku),
    quantity: Number(row.quantity),
    unit: String(row.unit),
    unitPriceKopecks: row.unit_price_kopecks === null ? null : Number(row.unit_price_kopecks),
    lineTotalKopecks: row.line_total_kopecks === null ? null : Number(row.line_total_kopecks),
    shippingEta: row.shipping_eta === null ? null : String(row.shipping_eta),
    shippingWave:
      row.shipping_wave === null ? null : (String(row.shipping_wave) as OrderItem['shippingWave']),
    status: row.status as OrderItem['status'],
  };
}

export function getOrder(database: DatabaseSync, number: string): Order | null {
  const row = database.prepare('SELECT * FROM orders WHERE number = ?').get(number) as
    OrderRow | undefined;
  if (!row) return null;
  const items = (
    database
      .prepare('SELECT * FROM order_items WHERE order_number = ? ORDER BY id')
      .all(number) as Record<string, unknown>[]
  ).map(mapItem);
  const invoice = getInvoice(database, number);
  if (!invoice) return null;
  return {
    number: row.number,
    paymentStatus: row.payment_status as Order['paymentStatus'],
    processedCount: row.processed_count,
    totalCount: row.total_count,
    currency: row.currency,
    totalKopecks: row.total_kopecks,
    paidKopecks: Number(row.paid_kopecks ?? 0),
    processingStatus: row.processing_status as Order['processingStatus'],
    payer: JSON.parse(row.payer_json) as Order['payer'],
    invoice: {
      number: invoice.number,
      filename: invoice.filename,
      url: '/invoice-demo.pdf',
      isTraining: invoice.isTraining,
      note: invoice.note,
    },
    items,
    processingNote: row.processing_note,
  };
}

export function getInvoice(database: DatabaseSync, number: string): InvoiceRecord | null {
  const row = database
    .prepare(
      'SELECT version, number, filename, is_training, note FROM invoices WHERE order_number = ? ORDER BY version DESC LIMIT 1',
    )
    .get(number) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    version: Number(row.version),
    number: String(row.number),
    filename: String(row.filename),
    isTraining: Number(row.is_training) === 1,
    note: String(row.note),
  };
}

export function getEvents(database: DatabaseSync, number: string): OrderEventRecord[] {
  const rows = database
    .prepare(
      'SELECT id, order_number, event_key, detail, created_at FROM order_events WHERE order_number = ? ORDER BY id',
    )
    .all(number) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: Number(row.id),
    orderNumber: String(row.order_number),
    eventKey: String(row.event_key),
    detail: String(row.detail),
    createdAt: String(row.created_at),
  }));
}

export function approveOrder(
  database: DatabaseSync,
  number: string,
  actor = 'buyer',
): Order | null {
  const order = database
    .prepare('SELECT processing_status, payment_status FROM orders WHERE number = ?')
    .get(number) as { processing_status: string; payment_status: string } | undefined;
  if (!order) return null;
  const alreadyApproved = database
    .prepare("SELECT 1 FROM order_events WHERE order_number = ? AND event_key = 'approved' LIMIT 1")
    .get(number);
  if (alreadyApproved) throw new Error('ALREADY_APPROVED');
  if (!['ready_for_approval', 'partial_paid'].includes(order.processing_status)) {
    throw new Error('ORDER_NOT_READY_FOR_APPROVAL');
  }
  const nextProcessingStatus =
    order.payment_status === 'paid' ? 'in_delivery' : order.processing_status;
  database
    .prepare('UPDATE orders SET processing_status = ? WHERE number = ?')
    .run(nextProcessingStatus, number);
  database
    .prepare('INSERT INTO order_events (order_number, event_key, detail) VALUES (?, ?, ?)')
    .run(number, 'approved', `Подбор согласован покупателем (${actor})`);
  return getOrder(database, number);
}
