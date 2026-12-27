import { describe, expect, it } from 'vitest';
import orderData from '../data/order.json';
import { buildShipmentWaves, countMatched, sumMatchedKopecks } from '../domain/calculations';
import { itemsForStatus, STATUS_ORDER, STATUS_VIEWS } from '../domain/statusMachine';
import type { Order } from '../domain/types';
import { itemsToCsv } from '../utils/csv';
import { formatRubles, formatRublesCompact } from '../utils/format';

const order = orderData as Order;

describe('order calculations', () => {
  it('keeps the source total at 13,178,600 kopecks and excludes pending', () => {
    expect(sumMatchedKopecks(order.items)).toBe(13178600);
    expect(countMatched(order.items)).toBe(9);
    expect(order.items[9].lineTotalKopecks).toBeNull();
  });

  it('shows two source shipping waves with exact totals', () => {
    expect(buildShipmentWaves(order.items)).toEqual([
      { label: '2–3 раб. дня', detail: 'после оплаты', count: 7, totalKopecks: 6584400 },
      { label: '5–7 раб. дней', detail: 'после оплаты', count: 2, totalKopecks: 6594200 },
    ]);
  });

  it('formats rubles with stable decimal output', () => {
    expect(formatRubles(13178600)).toBe('131 786,00 ₽');
    expect(formatRublesCompact(6584400)).toBe('65 844 ₽');
  });
});

describe('status machine', () => {
  it('defines all five processing states with payment contour', () => {
    expect(STATUS_ORDER).toHaveLength(5);
    expect(STATUS_ORDER).toEqual(['received', 'matching', 'ready_for_approval', 'in_delivery', 'completed']);
    expect(STATUS_VIEWS.received.paymentStatus).toBe('not_issued');
    expect(STATUS_VIEWS.matching.paymentStatus).toBe('unpaid');
    expect(STATUS_VIEWS.in_delivery.paymentStatus).toBe('paid');
    expect(STATUS_VIEWS.completed.paymentStatus).toBe('paid');
  });

  it('keeps the matching default source and uses demo estimate only from approval', () => {
    expect(countMatched(itemsForStatus(order, 'received'))).toBe(0);
    expect(countMatched(itemsForStatus(order, 'matching'))).toBe(9);
    const approvalItems = itemsForStatus(order, 'ready_for_approval');
    expect(countMatched(approvalItems)).toBe(10);
    expect(approvalItems[9].lineTotalKopecks).toBe(2080000);
    expect(sumMatchedKopecks(approvalItems)).toBe(15258600);
    expect(itemsForStatus(order, 'in_delivery')).toHaveLength(10);
    expect(itemsForStatus(order, 'completed')).toHaveLength(10);
  });
});

describe('CSV export', () => {
  it('starts with UTF-8 BOM and keeps pending values explicit', () => {
    const csv = itemsToCsv(order.items);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Ожидает подбора');
    expect(csv).toContain('На оценке');
    expect(csv.split('\r\n')).toHaveLength(11);
  });
});
