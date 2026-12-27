import type { Order, OrderItem, ProcessingStatus, StatusView } from './types';
import { countMatched, withDemoEstimate } from './calculations';

export const STATUS_ORDER: ProcessingStatus[] = [
  'received',
  'matching',
  'ready_for_approval',
  'in_delivery',
  'completed',
];

export const STATUS_VIEWS: Record<ProcessingStatus, StatusView> = {
  received: {
    id: 'received', label: 'Заявка принята', shortLabel: 'Принята',
    description: 'Мы получили заявку и передали её в работу снабженцу.',
    paymentLabel: 'Счёт ещё не сформирован', paymentStatus: 'not_issued', matchedCount: 0,
    actionLabel: 'Действий от вас не требуется', actionTone: 'quiet', invoiceAvailable: false, isDemoEstimate: false,
  },
  matching: {
    id: 'matching', label: 'Подбор позиций', shortLabel: 'Подбор',
    description: '9 позиций сопоставлены с поставщиками, одну ещё оцениваем.',
    paymentLabel: 'Предварительный счёт не оплачен', paymentStatus: 'unpaid', matchedCount: 9,
    actionLabel: 'Можно скачать предварительный счёт или дождаться полного подбора', actionTone: 'primary', invoiceAvailable: true, isDemoEstimate: false,
  },
  ready_for_approval: {
    id: 'ready_for_approval', label: 'Готово к согласованию и оплате', shortLabel: 'К оплате',
    description: 'Все 10 позиций получили предложение. Итог пересчитан в демо-сценарии.',
    paymentLabel: 'Итоговый счёт не оплачен', paymentStatus: 'unpaid', matchedCount: 10,
    actionLabel: 'Проверьте сопоставление и оплатите итоговый счёт', actionTone: 'primary', invoiceAvailable: true, isDemoEstimate: true,
  },
  in_delivery: {
    id: 'in_delivery', label: 'Оплачена · комплектация и отгрузка', shortLabel: 'В доставке',
    description: 'Оплата получена. Заказ собирается и уезжает двумя волнами.',
    paymentLabel: 'Оплачен', paymentStatus: 'paid', matchedCount: 10,
    actionLabel: 'Действий от вас не требуется', actionTone: 'success', invoiceAvailable: true, isDemoEstimate: true,
  },
  completed: {
    id: 'completed', label: 'Выполнена', shortLabel: 'Выполнена',
    description: 'Все позиции отгружены, документы по заявке закрыты.',
    paymentLabel: 'Оплачен', paymentStatus: 'paid', matchedCount: 10,
    actionLabel: 'Заявка закрыта', actionTone: 'success', invoiceAvailable: true, isDemoEstimate: true,
  },
};

export function getStatusView(status: ProcessingStatus): StatusView {
  return STATUS_VIEWS[status];
}

export function itemsForStatus(order: Order, status: ProcessingStatus): OrderItem[] {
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

export function progressForStatus(order: Order, status: ProcessingStatus): number {
  return Math.round((countMatched(itemsForStatus(order, status)) / order.totalCount) * 100);
}
