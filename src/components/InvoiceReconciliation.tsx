import type { Invoice, OrderItem } from '../domain/types';
import { formatRubles } from '../utils/format';
import type { InvoiceV2Variant } from '../utils/invoiceV2';

interface InvoiceReconciliationProps {
  invoice: Invoice;
  pdfItems: OrderItem[];
  currentItems: OrderItem[];
  pdfTotalKopecks: number;
  currentTotalKopecks: number;
  v2Variant?: InvoiceV2Variant;
  onOpenV2?: () => void;
}

function amount(value: number | null): string {
  return value === null ? 'Не входит' : formatRubles(value);
}

function differenceAmount(value: number): string {
  if (value === 0) return '0,00 ₽';
  return value > 0 ? `+${formatRubles(value)}` : `-${formatRubles(Math.abs(value))}`;
}

export function InvoiceReconciliation({
  invoice,
  pdfItems,
  currentItems,
  pdfTotalKopecks,
  currentTotalKopecks,
  v2Variant,
  onOpenV2,
}: InvoiceReconciliationProps) {
  const pdfById = new Map(pdfItems.map((item) => [item.id, item]));
  const totalDifference = currentTotalKopecks - pdfTotalKopecks;
  const addedCount = currentItems.filter((item) => !pdfById.has(item.id)).length;
  const differenceLabel =
    totalDifference === 0
      ? 'Сверено · расхождение 0,00 ₽'
      : `${
          addedCount > 0 ? `+${addedCount} ${addedCount === 1 ? 'позиция' : 'позиции'} / ` : ''
        }${differenceAmount(totalDifference)} → нужен счёт v2`;

  return (
    <div className="reconciliation-panel">
      <div className="reconciliation-summary">
        <div>
          <span>PDF {invoice.number}</span>
          <strong className="tabular-nums">{formatRubles(pdfTotalKopecks)}</strong>
        </div>
        <div>
          <span>Текущая спецификация</span>
          <strong className="tabular-nums">{formatRubles(currentTotalKopecks)}</strong>
        </div>
        <div className={totalDifference === 0 ? 'is-matched' : 'is-different'}>
          <span>Результат сверки</span>
          <strong>{differenceLabel}</strong>
        </div>
      </div>
      {v2Variant && onOpenV2 && (
        <button
          type="button"
          className="button button--outline v2-invoice-button"
          onClick={onOpenV2}
        >
          Открыть учебный счёт v2 (печать / PDF)
        </button>
      )}
      <div className="reconciliation-table-wrap">
        <table className="reconciliation-table">
          <thead>
            <tr>
              <th scope="col">№</th>
              <th scope="col">Позиция</th>
              <th scope="col">PDF</th>
              <th scope="col">Спецификация</th>
              <th scope="col">Разница</th>
            </tr>
          </thead>
          <tbody>
            {currentItems.map((item) => {
              const pdfItem = pdfById.get(item.id);
              const pdfAmount = pdfItem?.lineTotalKopecks ?? null;
              const currentAmount = item.lineTotalKopecks;
              const difference = (currentAmount ?? 0) - (pdfAmount ?? 0);
              return (
                <tr key={item.id}>
                  <td className="tabular-nums">{String(item.id).padStart(2, '0')}</td>
                  <td>
                    <strong>{item.clientName}</strong>
                    <small>{pdfItem ? 'Есть в PDF' : 'Добавлено после v1'}</small>
                  </td>
                  <td className="tabular-nums">{amount(pdfAmount)}</td>
                  <td className="tabular-nums">
                    {currentAmount === null ? 'Ожидает подбора' : formatRubles(currentAmount)}
                  </td>
                  <td className={`tabular-nums ${difference !== 0 ? 'is-different' : ''}`}>
                    {differenceAmount(difference)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="reconciliation-note">
        PDF v1 остаётся неизменным. При появлении новой позиции или изменении суммы нужен новый счёт
        v2.
      </p>
    </div>
  );
}
