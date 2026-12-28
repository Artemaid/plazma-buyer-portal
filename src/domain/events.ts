import type { DemoScenario, Order } from './types';
import {
  calculateDueKopecks,
  countMatched,
  sumMatchedKopecks,
  withDemoEstimate,
} from './calculations';
import { formatRubles } from '../utils/format';

export interface OrderEvent {
  id: string;
  eventKey: string;
  label: string;
  detail: string;
}

export function eventsForStatus(order: Order, status: DemoScenario): OrderEvent[] {
  const estimatedItems = withDemoEstimate(order.items);
  const estimatedTotal = sumMatchedKopecks(estimatedItems);
  const pendingItem = order.items.find((item) => item.status === 'pending');
  const paidKopecks =
    status === 'partial_paid'
      ? order.paidKopecks > 0
        ? order.paidKopecks
        : order.totalKopecks
      : order.totalKopecks;
  const events: OrderEvent[] = [
    {
      id: 'demo-received',
      eventKey: 'received',
      label: 'Этап 1',
      detail: `Заявка №${order.number} принята в систему`,
    },
  ];
  if (status !== 'received') {
    events.push({
      id: 'demo-matching',
      eventKey: 'matching',
      label: 'Этап 2',
      detail: `Подобраны ${order.processedCount} из ${order.totalCount} позиций на ${formatRubles(order.totalKopecks)}`,
    });
    events.push({
      id: 'demo-invoice',
      eventKey: 'invoice_created',
      label: 'Этап 3',
      detail: `Сформирован предварительный счёт ${order.invoice.number}`,
    });
    events.push({
      id: 'demo-pending',
      eventKey: 'pending_supplier_match',
      label: 'Этап 4',
      detail: pendingItem
        ? `Позиция №${pendingItem.id} передана на подбор поставщику`
        : 'Неподобранные позиции переданы снабженцу',
    });
  }
  if (
    status === 'ready_for_approval' ||
    status === 'partial_paid' ||
    status === 'in_delivery' ||
    status === 'completed'
  ) {
    events.push({
      id: 'demo-ready',
      eventKey: 'ready_for_approval',
      label: 'Этап 5',
      detail: `Все ${countMatched(estimatedItems)} позиций получили учебную оценку, итог ${formatRubles(estimatedTotal)}`,
    });
  }
  if (status === 'partial_paid') {
    events.push({
      id: 'demo-partial',
      eventKey: 'partial_paid',
      label: 'Развилка',
      detail: `Счёт v1 оплачен на ${formatRubles(paidKopecks)}, сформирована доплата v2 на ${formatRubles(calculateDueKopecks(estimatedTotal, paidKopecks))}`,
    });
  }
  if (status === 'in_delivery' || status === 'completed') {
    events.push({
      id: 'demo-delivery',
      eventKey: 'in_delivery',
      label: 'Этап 6',
      detail: 'Оплата подтверждена, начата комплектация двумя волнами',
    });
  }
  if (status === 'completed')
    events.push({
      id: 'demo-completed',
      eventKey: 'completed',
      label: 'Этап 7',
      detail: 'Все позиции отгружены, документы по заявке закрыты',
    });
  return events;
}
