import type {
  DemoScenario,
  ItemSort,
  Order,
  OrderItem,
  ShipmentWave,
  ShipmentWaveKey,
} from './types';

export const DEMO_PENDING_UNIT_PRICE_KOPECKS = 520000;
export const isMatched = (item: OrderItem): boolean => item.status === 'matched';
export function sumMatchedKopecks(items: OrderItem[]): number {
  return items.reduce(
    (sum, item) =>
      sum + (isMatched(item) && item.lineTotalKopecks !== null ? item.lineTotalKopecks : 0),
    0,
  );
}
export function countMatched(items: OrderItem[]): number {
  return items.filter(isMatched).length;
}
export function pluralizePositions(count: number): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'позиций';
  if (mod10 === 1) return 'позиция';
  if (mod10 >= 2 && mod10 <= 4) return 'позиции';
  return 'позиций';
}
export function shipmentWaveKey(item: OrderItem): Exclude<ShipmentWaveKey, 'all'> {
  if (item.status === 'pending' || !item.shippingEta) return 'pending';
  return item.shippingWave ?? 'pending';
}
export function filterItemsByWave(items: OrderItem[], wave: ShipmentWaveKey): OrderItem[] {
  return wave === 'all' ? items : items.filter((item) => shipmentWaveKey(item) === wave);
}
export function sortItems(items: OrderItem[], sort: ItemSort): OrderItem[] {
  return [...items].sort((a, b) => {
    if (sort === 'number') return a.id - b.id;
    if (sort === 'price_desc')
      return (b.lineTotalKopecks ?? -1) - (a.lineTotalKopecks ?? -1) || a.id - b.id;
    const order: Record<Exclude<ShipmentWaveKey, 'all'>, number> = {
      '2-3': 0,
      '5-7': 1,
      pending: 2,
    };
    return order[shipmentWaveKey(a)] - order[shipmentWaveKey(b)] || a.id - b.id;
  });
}
export function buildShipmentWaves(items: OrderItem[]): ShipmentWave[] {
  const grouped = new Map<'2-3' | '5-7', { count: number; totalKopecks: number }>();
  for (const item of items) {
    if (!isMatched(item) || item.lineTotalKopecks === null || !item.shippingWave) continue;
    const key = item.shippingWave;
    if (key !== '2-3' && key !== '5-7') continue;
    const existing = grouped.get(key) ?? { count: 0, totalKopecks: 0 };
    grouped.set(key, {
      count: existing.count + 1,
      totalKopecks: existing.totalKopecks + item.lineTotalKopecks,
    });
  }
  const waves: ShipmentWave[] = [
    {
      key: '2-3',
      label: '2–3 раб. дня',
      detail: 'после оплаты',
      ...(grouped.get('2-3') ?? { count: 0, totalKopecks: 0 }),
    },
    {
      key: '5-7',
      label: '5–7 раб. дней',
      detail: 'после оплаты',
      ...(grouped.get('5-7') ?? { count: 0, totalKopecks: 0 }),
    },
  ];
  return waves.filter((wave): wave is ShipmentWave => wave.count > 0);
}
export function withDemoEstimate(items: OrderItem[]): OrderItem[] {
  return items.map((item) =>
    item.status !== 'pending'
      ? item
      : {
          ...item,
          supplierName: 'Тройник ПВХ переходной DN160/110, 45° · демо-оценка',
          supplierSku: 'DEMO-010',
          unitPriceKopecks: DEMO_PENDING_UNIT_PRICE_KOPECKS,
          lineTotalKopecks: DEMO_PENDING_UNIT_PRICE_KOPECKS * item.quantity,
          shippingEta: '5-7 рабочих дней после оплаты',
          shippingWave: '5-7',
          status: 'matched' as const,
        },
  );
}
export function calculateDueKopecks(totalKopecks: number, paidKopecks: number): number {
  return Math.max(totalKopecks - paidKopecks, 0);
}

export function paidKopecksForStatus(order: Order, status: DemoScenario): number {
  if (status === 'partial_paid') {
    return order.paidKopecks > 0 ? order.paidKopecks : order.totalKopecks;
  }
  if (status === 'in_delivery' || status === 'completed') return order.totalKopecks;
  return order.paidKopecks;
}
