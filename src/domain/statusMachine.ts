import type { DemoScenario, Order, OrderItem, ProcessingStatus, StatusView } from './types';
import { countMatched, withDemoEstimate } from './calculations';

export const STATUS_ORDER: ProcessingStatus[] = [
  'received',
  'matching',
  'ready_for_approval',
  'in_delivery',
  'completed',
];
export const DEMO_SCENARIOS: DemoScenario[] = [
  'received',
  'matching',
  'partial_paid',
  'ready_for_approval',
  'in_delivery',
  'completed',
];
export const STAGE_PROGRESS = [0, 25, 50, 75, 100] as const;

export const STATUS_VIEWS: Record<DemoScenario, StatusView> = {
  received: {
    id: 'received',
    processingStatus: 'received',
    stepPosition: 0,
    label: 'Заявка принята',
    shortLabel: 'Принята',
    description: 'Мы получили заявку и передали её в работу снабженцу.',
    paymentLabel: 'Счёт ещё не сформирован',
    paymentStatus: 'not_issued',
    matchedCount: 0,
    actionLabel: 'Действий от Вас не требуется',
    actionTone: 'quiet',
    invoiceAvailable: false,
    isDemoEstimate: false,
    railNote: 'Позиции ещё в работе у снабженца. Стоимость и счёт появятся после подбора.',
  },
  matching: {
    id: 'matching',
    processingStatus: 'matching',
    stepPosition: 1,
    label: 'Подбор позиций',
    shortLabel: 'Подбор',
    description: '9 позиций сопоставлены с поставщиками, одну ещё оцениваем.',
    paymentLabel: 'Предварительный счёт не оплачен',
    paymentStatus: 'unpaid',
    matchedCount: 9,
    actionLabel: 'Можно скачать предварительный счёт или дождаться полного подбора',
    actionTone: 'primary',
    invoiceAvailable: true,
    isDemoEstimate: false,
    railNote:
      'Предварительный счёт можно скачать уже сейчас. Цена изменится после подбора 10-й позиции.',
  },
  ready_for_approval: {
    id: 'ready_for_approval',
    processingStatus: 'ready_for_approval',
    stepPosition: 2,
    label: 'Готово к согласованию и оплате',
    shortLabel: 'К оплате',
    description: 'Все 10 позиций получили предложение. Итог пересчитан в демо-сценарии.',
    paymentLabel: 'Итоговый счёт не оплачен',
    paymentStatus: 'unpaid',
    matchedCount: 10,
    actionLabel: 'Проверьте сопоставление и оплатите итоговый счёт',
    actionTone: 'primary',
    invoiceAvailable: true,
    isDemoEstimate: true,
    railNote:
      'Проверьте 10 сопоставлений. В production после оценки 10-й позиции будет сформирован счёт v2.',
  },
  partial_paid: {
    id: 'partial_paid',
    processingStatus: 'matching',
    stepPosition: 1,
    label: 'Подбор завершён · требуется доплата',
    shortLabel: 'Доплата',
    description: 'Предварительный счёт оплачен, 10-я позиция добавлена после оплаты.',
    paymentLabel: 'Оплачено 9/10 · требуется доплата',
    paymentStatus: 'partial_paid',
    matchedCount: 10,
    actionLabel: 'Проверьте новую позицию и внесите доплату',
    actionTone: 'primary',
    invoiceAvailable: true,
    isDemoEstimate: true,
    railNote: 'Счёт v1 уже оплачен. Проверьте 10-ю позицию и доплатите разницу по счёту v2.',
  },
  in_delivery: {
    id: 'in_delivery',
    processingStatus: 'in_delivery',
    stepPosition: 3,
    label: 'Оплачена · комплектация и отгрузка',
    shortLabel: 'В доставке',
    description: 'Оплата получена. Заказ собирается и уезжает двумя волнами.',
    paymentLabel: 'Оплачен',
    paymentStatus: 'paid',
    matchedCount: 10,
    actionLabel: 'Действий от Вас не требуется',
    actionTone: 'success',
    invoiceAvailable: true,
    isDemoEstimate: true,
    railNote: 'Оплата подтверждена. Следите за двумя волнами комплектации и отгрузки.',
  },
  completed: {
    id: 'completed',
    processingStatus: 'completed',
    stepPosition: 4,
    label: 'Выполнена',
    shortLabel: 'Выполнена',
    description: 'Все позиции отгружены, документы по заявке закрыты.',
    paymentLabel: 'Оплачен',
    paymentStatus: 'paid',
    matchedCount: 10,
    actionLabel: 'Заявка закрыта',
    actionTone: 'success',
    invoiceAvailable: true,
    isDemoEstimate: true,
    railNote: 'Заявка закрыта. Все позиции отгружены, документы доступны для сверки.',
  },
};

export function getStatusView(status: DemoScenario): StatusView {
  return STATUS_VIEWS[status];
}

export function itemsForStatus(order: Order, status: DemoScenario): OrderItem[] {
  if (status === 'received') {
    return order.items.map((item) => ({
      ...item,
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      status: 'pending',
    }));
  }
  if (status === 'matching') return order.items;
  return withDemoEstimate(order.items);
}

export function selectionProgressForStatus(order: Order, status: DemoScenario): number {
  return Math.round((countMatched(itemsForStatus(order, status)) / order.totalCount) * 100);
}

export function stageProgressForStatus(status: DemoScenario): number {
  return STAGE_PROGRESS[STATUS_VIEWS[status].stepPosition];
}
