import type { DemoScenario } from './types';

export interface OrderEvent {
  label: string;
  detail: string;
}

export function eventsForStatus(status: DemoScenario): OrderEvent[] {
  const events: OrderEvent[] = [{ label: 'Этап 1', detail: 'Заявка №853933 принята в систему' }];
  if (status !== 'received') {
    events.push({ label: 'Этап 2', detail: 'Подобраны 9 из 10 позиций на 131 786 ₽' });
    events.push({ label: 'Этап 3', detail: 'Сформирован предварительный счёт DEMO-853933' });
    events.push({ label: 'Этап 4', detail: 'Позиция №10 передана на подбор поставщику' });
  }
  if (
    status === 'ready_for_approval' ||
    status === 'partial_paid' ||
    status === 'in_delivery' ||
    status === 'completed'
  ) {
    events.push({
      label: 'Этап 5',
      detail: 'Все 10 позиций получили учебную оценку, итог 152 586 ₽',
    });
  }
  if (status === 'partial_paid') {
    events.push({
      label: 'Развилка',
      detail: 'Счёт v1 оплачен на 131 786 ₽, сформирована доплата v2 на 20 800 ₽',
    });
  }
  if (status === 'in_delivery' || status === 'completed') {
    events.push({
      label: 'Этап 6',
      detail: 'Оплата подтверждена, начата комплектация двумя волнами',
    });
  }
  if (status === 'completed')
    events.push({ label: 'Этап 7', detail: 'Все позиции отгружены, документы по заявке закрыты' });
  return events;
}
