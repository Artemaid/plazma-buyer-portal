import type { OrderItem, ShipmentWave } from './types';

export const isMatched = (item: OrderItem): boolean => item.status === 'matched';

export function sumMatchedKopecks(items: OrderItem[]): number {
  return items.reduce((sum, item) => {
    return sum + (isMatched(item) && item.lineTotalKopecks !== null ? item.lineTotalKopecks : 0);
  }, 0);
}

export function countMatched(items: OrderItem[]): number {
  return items.filter(isMatched).length;
}

export function buildShipmentWaves(items: OrderItem[]): ShipmentWave[] {
  const grouped = new Map<string, { count: number; totalKopecks: number }>();
  for (const item of items) {
    if (!isMatched(item) || item.lineTotalKopecks === null || !item.shippingEta) continue;
    const key = item.shippingEta;
    const existing = grouped.get(key) ?? { count: 0, totalKopecks: 0 };
    grouped.set(key, {
      count: existing.count + 1,
      totalKopecks: existing.totalKopecks + item.lineTotalKopecks,
    });
  }

  return [
    { key: '2-3', label: '2–3 раб. дня', detail: 'после оплаты', ...grouped.get('2-3 рабочих дня после оплаты') },
    { key: '5-7', label: '5–7 раб. дней', detail: 'после оплаты', ...grouped.get('5-7 рабочих дней после оплаты') },
  ].filter((wave): wave is { key: string; label: string; detail: string; count: number; totalKopecks: number } =>
    typeof wave.count === 'number',
  ).map(({ key: _key, ...wave }) => wave);
}

export function withDemoEstimate(items: OrderItem[]): OrderItem[] {
  return items.map((item) => {
    if (item.status !== 'pending') return item;
    const unitPriceKopecks = 520000;
    return {
      ...item,
      supplierName: 'Тройник ПВХ переходной DN160/110, 45° · демо-оценка',
      supplierSku: 'DEMO-010',
      unitPriceKopecks,
      lineTotalKopecks: unitPriceKopecks * item.quantity,
      shippingEta: '5-7 рабочих дней после оплаты',
      status: 'matched' as const,
    };
  });
}
