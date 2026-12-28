import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import orderData from '../data/order.json';
import {
  buildShipmentWaves,
  calculateDueKopecks,
  countMatched,
  filterItemsByWave,
  paidKopecksForStatus,
  pluralizePositions,
  sortItems,
  sumMatchedKopecks,
} from '../domain/calculations';
import { itemsForStatus, STATUS_ORDER, STATUS_VIEWS } from '../domain/statusMachine';
import type { Order } from '../domain/types';
import { itemsToCsv } from '../utils/csv';
import { buildExecutiveBrief } from '../utils/executiveBrief';
import { formatRubles, formatRublesCompact } from '../utils/format';
const order = orderData as Order;
const positionsCsv = readFileSync(new URL('../data/positions.csv', import.meta.url), 'utf8');

describe('order calculations', () => {
  it('keeps the source total at 13,178,600 kopecks and excludes pending', () => {
    expect(sumMatchedKopecks(order.items)).toBe(13178600);
    expect(countMatched(order.items)).toBe(9);
    expect(order.items[9].lineTotalKopecks).toBeNull();
  });
  it('matches order.json with positions.csv for every source item', () => {
    expect(positionsCsv.split(/\r?\n/).filter(Boolean)).toHaveLength(11);
    for (const item of order.items) {
      expect(positionsCsv).toContain(item.clientName);
      expect(positionsCsv).toContain(String(item.quantity));
      expect(positionsCsv).toContain(item.status);
      if (item.lineTotalKopecks !== null)
        expect(positionsCsv).toContain(String(item.lineTotalKopecks));
    }
  });
  it('shows two source shipping waves with exact totals', () => {
    expect(buildShipmentWaves(order.items)).toEqual([
      {
        key: '2-3',
        label: '2–3 раб. дня',
        detail: 'после оплаты',
        count: 7,
        totalKopecks: 6584400,
      },
      {
        key: '5-7',
        label: '5–7 раб. дней',
        detail: 'после оплаты',
        count: 2,
        totalKopecks: 6594200,
      },
    ]);
  });
  it('formats rubles with stable decimal output', () => {
    expect(formatRubles(13178600)).toBe('131 786,00 ₽');
    expect(formatRublesCompact(6584400)).toBe('65 844 ₽');
  });
  it('pluralizes positions in Russian', () => {
    expect([1, 21].map(pluralizePositions)).toEqual(['позиция', 'позиция']);
    expect([2, 3, 4, 22].map(pluralizePositions)).toEqual([
      'позиции',
      'позиции',
      'позиции',
      'позиции',
    ]);
    expect([5, 10, 11, 12, 14, 25].map(pluralizePositions)).toEqual([
      'позиций',
      'позиций',
      'позиций',
      'позиций',
      'позиций',
      'позиций',
    ]);
  });
  it('sorts by price and filters by shipping wave', () => {
    expect(sortItems(order.items, 'price_desc')[0].id).toBe(8);
    expect(filterItemsByWave(order.items, '2-3')).toHaveLength(7);
    expect(filterItemsByWave(order.items, '5-7')).toHaveLength(2);
    expect(filterItemsByWave(order.items, 'pending')).toHaveLength(1);
  });
});

describe('status machine', () => {
  it('keeps five processing states and exposes the payment branch separately', () => {
    expect(STATUS_ORDER).toHaveLength(5);
    expect(STATUS_VIEWS.received.paymentStatus).toBe('not_issued');
    expect(STATUS_VIEWS.matching.paymentStatus).toBe('unpaid');
    expect(STATUS_VIEWS.partial_paid.paymentStatus).toBe('partial_paid');
    expect(STATUS_VIEWS.in_delivery.paymentStatus).toBe('paid');
  });
  it('uses the demo estimate only outside the source matching state', () => {
    expect(countMatched(itemsForStatus(order, 'received'))).toBe(0);
    expect(countMatched(itemsForStatus(order, 'matching'))).toBe(9);
    const approvalItems = itemsForStatus(order, 'ready_for_approval');
    expect(countMatched(approvalItems)).toBe(10);
    expect(sumMatchedKopecks(approvalItems)).toBe(15258600);
    expect(calculateDueKopecks(15258600, 13178600)).toBe(2080000);
    expect(itemsForStatus(order, 'partial_paid')).toHaveLength(10);
  });
  it('derives paid amount from the active payment scenario', () => {
    expect(paidKopecksForStatus(order, 'matching')).toBe(0);
    expect(paidKopecksForStatus(order, 'partial_paid')).toBe(order.totalKopecks);
    expect(paidKopecksForStatus(order, 'in_delivery')).toBe(order.totalKopecks);
  });
});

describe('CSV export', () => {
  it('starts with UTF-8 BOM and keeps pending values explicit', () => {
    const csv = itemsToCsv(order.items);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Ожидает подбора');
    expect(csv).toContain('На оценке');
    expect(csv.split('\r\n')).toHaveLength(11);
    expect(csv).toContain('16304,00');
    expect(csv).toContain(';');
  });
  it('escapes spreadsheet formulas, separators and line breaks', () => {
    const csv = itemsToCsv([
      {
        ...order.items[0],
        clientName: '=HYPERLINK("https://example.com";"open")\nnext',
      },
    ]);
    expect(csv).toContain('\'=HYPERLINK(""https://example.com"";""open"")\nnext');
  });
});

describe('executive brief', () => {
  it('uses the current 9/10 logistics and concentration facts', () => {
    const brief = buildExecutiveBrief({
      order,
      status: 'matching',
      statusLabel: 'Подбор позиций',
      items: order.items,
      totalKopecks: sumMatchedKopecks(order.items),
      matchedCount: countMatched(order.items),
      waves: buildShipmentWaves(order.items),
    });
    expect(brief).toContain('65 942,00 ₽ (50% текущего итога)');
    expect(brief).toContain('48 700,00 ₽ (37% текущего итога)');
    expect(brief).toContain('позиция №10');

    const deliveryItems = itemsForStatus(order, 'in_delivery');
    const deliveryBrief = buildExecutiveBrief({
      order,
      status: 'in_delivery',
      statusLabel: STATUS_VIEWS.in_delivery.label,
      items: deliveryItems,
      totalKopecks: sumMatchedKopecks(deliveryItems),
      matchedCount: countMatched(deliveryItems),
      waves: buildShipmentWaves(deliveryItems),
    });
    expect(deliveryBrief).toContain('контролировать волны 2-3 и 5-7 рабочих дней');

    const completedItems = itemsForStatus(order, 'completed');
    const completedBrief = buildExecutiveBrief({
      order,
      status: 'completed',
      statusLabel: STATUS_VIEWS.completed.label,
      items: completedItems,
      totalKopecks: sumMatchedKopecks(completedItems),
      matchedCount: countMatched(completedItems),
      waves: buildShipmentWaves(completedItems),
    });
    expect(completedBrief).toContain('проверить закрывающие документы');
  });
});
