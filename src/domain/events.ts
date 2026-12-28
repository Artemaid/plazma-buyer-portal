import type { DemoScenario } from './types';

export interface OrderEvent {
  id: string;
  label: string;
  detail: string;
}

export function eventsForStatus(status: DemoScenario): OrderEvent[] {
  const events: OrderEvent[] = [
    { id: 'demo-received', label: 'Этап 1', detail: 'Заявка принята в систему' },
  ];
  if (status !== 'received') {
    events.push({ id: 'demo-matching', label: 'Этап 2', detail: 'Подбор позиций зафиксирован' });
    events.push({
      id: 'demo-invoice',
      label: 'Этап 3',
      detail: 'Сформирован предварительный счёт',
    });
    events.push({
      id: 'demo-pending',
      label: 'Этап 4',
      detail: 'Неподобранные позиции переданы снабженцу',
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
      label: 'Этап 5',
      detail: 'Все позиции получили учебную оценку, итог пересчитан',
    });
  }
  if (status === 'partial_paid') {
    events.push({
      id: 'demo-partial',
      label: 'Развилка',
      detail: 'Счёт v1 оплачен, сформирована доплата v2',
    });
  }
  if (status === 'in_delivery' || status === 'completed') {
    events.push({
      id: 'demo-delivery',
      label: 'Этап 6',
      detail: 'Оплата подтверждена, начата комплектация двумя волнами',
    });
  }
  if (status === 'completed')
    events.push({
      id: 'demo-completed',
      label: 'Этап 7',
      detail: 'Все позиции отгружены, документы по заявке закрыты',
    });
  return events;
}
