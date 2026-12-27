import type { DemoScenario, Order, OrderItem, ShipmentWave } from '../domain/types';
import { formatRubles } from './format';

interface ExecutiveBriefInput {
  order: Order;
  status: DemoScenario;
  statusLabel: string;
  items: OrderItem[];
  totalKopecks: number;
  matchedCount: number;
  waves: ShipmentWave[];
}

function plainRubles(kopecks: number): string {
  return formatRubles(kopecks).replaceAll('\u00a0', ' ');
}

function sharePercent(partKopecks: number, totalKopecks: number): number {
  return totalKopecks > 0 ? Math.round((partKopecks / totalKopecks) * 100) : 0;
}

export function buildExecutiveBrief({
  order,
  status,
  statusLabel,
  items,
  totalKopecks,
  matchedCount,
  waves,
}: ExecutiveBriefInput): string {
  const fiveSevenWave = waves.find((wave) => wave.key === '5-7');
  const dn160TotalKopecks = items.reduce((sum, item) => {
    const searchable = `${item.clientName} ${item.supplierName ?? ''}`;
    return searchable.includes('DN160') && item.lineTotalKopecks !== null
      ? sum + item.lineTotalKopecks
      : sum;
  }, 0);
  const pendingItem =
    items.find((item) => item.id === 10 && item.status === 'pending') ??
    items.find((item) => item.status === 'pending');
  const riskLine = pendingItem
    ? `Риск: позиция №${pendingItem.id} «${pendingItem.clientName}» (${pendingItem.quantity} ${pendingItem.unit}) ещё не подобрана. Перед частичной отгрузкой подтвердить совместимость переходника DN160/DN110.`
    : 'Риск: все позиции подобраны. Можно переходить к сверке счёта и согласованию оплаты.';
  const nextStep =
    status === 'in_delivery'
      ? 'Следующий шаг: контролировать волны 2-3 и 5-7 рабочих дней до получения заказа.'
      : status === 'completed'
        ? 'Следующий шаг: проверить закрывающие документы и закрыть заявку.'
        : pendingItem
          ? 'Следующий шаг: получить срок подбора и не закрывать заявку до проверки стыка.'
          : 'Следующий шаг: сверить счёт v2 и согласовать оплату.';

  return [
    `Заявка №${order.number} · ${statusLabel}`,
    `Итог: ${status === 'received' ? 'сумма ещё не сформирована' : plainRubles(totalKopecks)} · подобрано ${matchedCount}/${order.totalCount}.`,
    fiveSevenWave && fiveSevenWave.totalKopecks > 0
      ? `Логистика: ${plainRubles(fiveSevenWave.totalKopecks)} (${sharePercent(fiveSevenWave.totalKopecks, totalKopecks)}% текущего итога) едет 5-7 рабочих дней.`
      : 'Логистика: волна 5-7 рабочих дней пока не сформирована.',
    dn160TotalKopecks > 0
      ? `Концентрация: позиции DN160 составляют ${plainRubles(dn160TotalKopecks)} (${sharePercent(dn160TotalKopecks, totalKopecks)}% текущего итога).`
      : 'Концентрация: позиции DN160 пока не оценены.',
    riskLine,
    nextStep,
  ].join('\n');
}
