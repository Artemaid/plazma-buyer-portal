import type { Order } from '../domain/types';

export interface ApiEvent {
  id: number;
  orderNumber: string;
  eventKey: string;
  detail: string;
  createdAt: string;
}

export type ApiMode = 'Static JSON' | 'Live REST API + SQLite';

const APPROVAL_ERRORS: Record<string, string> = {
  ALREADY_APPROVED: 'Согласование уже было записано',
  ORDER_NOT_READY_FOR_APPROVAL: 'Согласование доступно после полного подбора',
  INTERNAL_ERROR: 'Сервер временно недоступен. Попробуйте ещё раз',
  INVALID_URL: 'Не удалось определить номер заявки',
};

function friendlyApprovalError(code: string | undefined, fallback: string): Error {
  return new Error(APPROVAL_ERRORS[code ?? ''] ?? fallback);
}

function apiUrl(pathname: string): string {
  const base = import.meta.env.VITE_API_BASE_URL ?? '';
  if (!base) return pathname;
  return `${base.replace(/\/$/, '')}${pathname}`;
}

function apiCanBeAvailable(): boolean {
  if (import.meta.env.VITE_API_BASE_URL) return true;
  return (
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) &&
    window.location.port === '3001'
  );
}

async function fetchWithTimeout(input: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 900);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function loadLiveOrder(
  number: string,
): Promise<{ order: Order; events: ApiEvent[] } | null> {
  if (!apiCanBeAvailable()) return null;
  try {
    const health = await fetchWithTimeout(apiUrl('/health'));
    if (!health.ok) return null;
    const response = await fetchWithTimeout(apiUrl(`/api/orders/${encodeURIComponent(number)}`));
    if (!response.ok) return null;
    return (await response.json()) as { order: Order; events: ApiEvent[] };
  } catch {
    return null;
  }
}

export async function approveLiveOrder(number: string): Promise<ApiEvent | null> {
  if (!apiCanBeAvailable()) return null;
  try {
    const response = await fetchWithTimeout(
      apiUrl(`/api/orders/${encodeURIComponent(number)}/approve`),
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ actor: 'buyer' }),
      },
    );
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        message?: string;
        error?: string;
      } | null;
      throw friendlyApprovalError(body?.error, body?.message ?? 'Согласование не принято сервером');
    }
    const body = (await response.json()) as { event?: ApiEvent };
    return body.event ?? null;
  } catch (error) {
    if (error instanceof Error && error.message !== 'Failed to fetch') {
      if (error.name === 'AbortError') {
        throw new Error('Сервер не ответил вовремя. Попробуйте ещё раз');
      }
      throw error;
    }
    throw new Error('Не удалось связаться с сервером согласования');
  }
}
