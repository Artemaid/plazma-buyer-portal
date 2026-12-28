import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import { approveOrder, getEvents, getInvoice, getOrder } from './db.js';
import type { DatabaseSync } from 'node:sqlite';

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  response.end(payload);
}

function sendError(response: ServerResponse, status: number, code: string, message: string): void {
  sendJson(response, status, { error: code, message });
}

function corsOriginFor(request: IncomingMessage): string | null {
  const allowedOrigins = (process.env.CORS_ORIGIN ?? '*')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (allowedOrigins.includes('*')) return '*';
  const requestOrigin = request.headers.origin;
  return requestOrigin && allowedOrigins.includes(requestOrigin) ? requestOrigin : null;
}

async function readJsonBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 32_000) throw new Error('BODY_TOO_LARGE');
    chunks.push(buffer);
  }
  if (size === 0) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new Error('INVALID_JSON');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    throw new Error('INVALID_JSON');
  return parsed as Record<string, unknown>;
}

function sendStatic(response: ServerResponse, pathname: string, staticRoot: string): boolean {
  const cleanPath = pathname === '/' ? '/index.html' : pathname;
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(cleanPath);
  } catch {
    return false;
  }
  const root = path.resolve(staticRoot);
  const candidate = path.resolve(root, `.${decodedPath}`);
  const relative = path.relative(root, candidate);
  if (
    relative.startsWith(`..${path.sep}`) ||
    relative === '..' ||
    path.isAbsolute(relative) ||
    !existsSync(candidate) ||
    !statSync(candidate).isFile()
  )
    return false;
  const extension = path.extname(candidate);
  const contentType =
    extension === '.html'
      ? 'text/html; charset=utf-8'
      : extension === '.js'
        ? 'text/javascript; charset=utf-8'
        : extension === '.css'
          ? 'text/css; charset=utf-8'
          : extension === '.svg'
            ? 'image/svg+xml'
            : extension === '.pdf'
              ? 'application/pdf'
              : 'application/octet-stream';
  const body = readFileSync(candidate);
  response.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': body.byteLength,
    'Cache-Control': 'no-cache',
  });
  response.end(body);
  return true;
}

export function createApiServer(
  database: DatabaseSync,
  invoicePath = path.resolve(process.cwd(), 'server/data/invoice-demo.pdf'),
  staticRoot = path.resolve(process.cwd(), 'dist'),
) {
  let invoiceBuffer: Buffer | undefined;
  function getInvoiceBuffer(): Buffer {
    invoiceBuffer ??= readFileSync(invoicePath);
    return invoiceBuffer;
  }

  return createServer(async (request, response) => {
    const corsOrigin = corsOriginFor(request);
    if (corsOrigin) {
      response.setHeader('Access-Control-Allow-Origin', corsOrigin);
      response.setHeader('Vary', 'Origin');
    }
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    if (request.method === 'OPTIONS') {
      response.writeHead(204);
      response.end();
      return;
    }
    const url = new URL(request.url ?? '/', 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean);
    try {
      if (request.method === 'GET' && url.pathname === '/health') {
        sendJson(response, 200, {
          status: 'ok',
          service: 'plazma-buyer-portal-api',
          storage: 'sqlite',
        });
        return;
      }
      if (parts[0] !== 'api' || parts[1] !== 'orders' || !parts[2]) {
        if (request.method === 'GET' && sendStatic(response, url.pathname, staticRoot)) return;
        sendError(response, 404, 'NOT_FOUND', 'Route not found');
        return;
      }
      let orderNumber: string;
      try {
        orderNumber = decodeURIComponent(parts[2]);
      } catch {
        sendError(response, 400, 'INVALID_URL', 'Invalid URL encoding');
        return;
      }
      if (request.method === 'GET' && parts.length === 3) {
        const order = getOrder(database, orderNumber);
        if (!order) {
          sendError(response, 404, 'ORDER_NOT_FOUND', 'Order not found');
          return;
        }
        sendJson(response, 200, { order, events: getEvents(database, orderNumber) });
        return;
      }
      if (request.method === 'GET' && parts[3] === 'events') {
        if (!getOrder(database, orderNumber)) {
          sendError(response, 404, 'ORDER_NOT_FOUND', 'Order not found');
          return;
        }
        sendJson(response, 200, { orderNumber, events: getEvents(database, orderNumber) });
        return;
      }
      if (request.method === 'GET' && parts[3] === 'invoice') {
        const invoice = getInvoice(database, orderNumber);
        if (!invoice) {
          sendError(response, 404, 'INVOICE_NOT_FOUND', 'Invoice not found');
          return;
        }
        const pdf = getInvoiceBuffer();
        response.writeHead(200, {
          'Content-Type': 'application/pdf',
          'Content-Length': pdf.byteLength,
          'Content-Disposition': `inline; filename="${invoice.filename}"`,
          'Cache-Control': 'no-store',
        });
        response.end(pdf);
        return;
      }
      if (request.method === 'POST' && parts[3] === 'approve') {
        const body = await readJsonBody(request);
        const actor =
          typeof body.actor === 'string' && body.actor.length <= 120 ? body.actor : 'buyer';
        const order = approveOrder(database, orderNumber, actor);
        if (!order) {
          sendError(response, 404, 'ORDER_NOT_FOUND', 'Order not found');
          return;
        }
        sendJson(response, 200, { order, event: getEvents(database, orderNumber).at(-1) });
        return;
      }
      sendError(response, 404, 'NOT_FOUND', 'Route not found');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected server error';
      const status =
        message === 'ORDER_NOT_READY_FOR_APPROVAL' || message === 'ALREADY_APPROVED'
          ? 409
          : message === 'BODY_TOO_LARGE'
            ? 413
            : message === 'INVALID_JSON'
              ? 400
              : 500;
      if (status === 500) {
        console.error('Unhandled API error', error);
        sendError(response, 500, 'INTERNAL_ERROR', 'Unexpected server error');
      } else {
        sendError(response, status, message, message);
      }
    }
  });
}
