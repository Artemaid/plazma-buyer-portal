PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS orders (
  number TEXT PRIMARY KEY,
  processing_status TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  processed_count INTEGER NOT NULL,
  total_count INTEGER NOT NULL,
  total_kopecks INTEGER NOT NULL,
  paid_kopecks INTEGER NOT NULL,
  currency TEXT NOT NULL,
  payer_json TEXT NOT NULL,
  processing_note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER NOT NULL,
  order_number TEXT NOT NULL REFERENCES orders(number) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  supplier_name TEXT,
  supplier_sku TEXT,
  quantity INTEGER NOT NULL,
  unit TEXT NOT NULL,
  unit_price_kopecks INTEGER,
  line_total_kopecks INTEGER,
  shipping_eta TEXT,
  shipping_wave TEXT,
  status TEXT NOT NULL,
  PRIMARY KEY (order_number, id)
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL REFERENCES orders(number) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  number TEXT NOT NULL,
  filename TEXT NOT NULL,
  is_training INTEGER NOT NULL,
  note TEXT NOT NULL,
  UNIQUE (order_number, version)
);

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL REFERENCES orders(number) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
