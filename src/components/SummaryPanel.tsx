import { AlertCircle, Clipboard, Download, FileText, Printer } from 'lucide-react';
import type { DemoScenario, Invoice, PaymentStatus } from '../domain/types';
import { pluralizePositions } from '../domain/calculations';
import { formatRubles } from '../utils/format';

interface SummaryPanelProps {
  totalKopecks: number;
  matchedCount: number;
  totalCount: number;
  sourceTotalKopecks: number;
  paidKopecks: number;
  invoice: Invoice;
  status: DemoScenario;
  paymentStatus: PaymentStatus | 'not_issued';
  paymentLabel: string;
  invoiceAvailable: boolean;
  onScrollPending: () => void;
  onPreview: () => void;
  onCsv: () => void;
  onPrint: () => void;
  onCopyBrief: () => void;
}

export function SummaryPanel({
  totalKopecks,
  matchedCount,
  totalCount,
  sourceTotalKopecks,
  paidKopecks,
  invoice,
  status,
  paymentStatus,
  paymentLabel,
  invoiceAvailable,
  onScrollPending,
  onPreview,
  onCsv,
  onPrint,
  onCopyBrief,
}: SummaryPanelProps) {
  const isPending = matchedCount < totalCount;
  const pendingCount = totalCount - matchedCount;
  const isFullDemo = matchedCount === totalCount && status !== 'received' && status !== 'matching';
  const invoiceHref = `${import.meta.env.BASE_URL}invoice-demo.pdf`;
  const badgeTone =
    paymentStatus === 'paid'
      ? 'success'
      : paymentStatus === 'partial_paid'
        ? 'amber'
        : paymentStatus === 'not_issued'
          ? 'muted'
          : 'amber';
  return (
    <aside className="summary-panel" aria-labelledby="summary-title">
      <div className="summary-panel__label">
        <FileText size={15} aria-hidden="true" /> Итог заявки
      </div>
      <h2 id="summary-title" className="summary-total tabular-nums">
        {status === 'received' ? 'Пока нет суммы' : formatRubles(totalKopecks)}
      </h2>
      <p className="summary-caption">
        {status === 'received'
          ? 'Позиции ещё в работе у снабженца'
          : `Подобрано ${matchedCount} из ${totalCount} ${pluralizePositions(totalCount)}`}
      </p>
      {status !== 'received' && (
        <small className="summary-tax-note">
          Отдельное начисление НДС не предусмотрено (учебный счёт)
        </small>
      )}
      {isPending && status !== 'received' && (
        <button type="button" className="pending-callout" onClick={onScrollPending}>
          <AlertCircle size={16} aria-hidden="true" />
          <span>
            <b>
              {pendingCount} {pluralizePositions(pendingCount)}{' '}
              {pendingCount === 1 ? 'ожидает' : 'ожидают'} подбора
            </b>
            <small>Итог изменится после оценки</small>
          </span>
        </button>
      )}
      {status === 'received' && (
        <div className="empty-total">Стоимость появится после подбора позиций</div>
      )}
      {paymentStatus === 'partial_paid' && (
        <div className="payment-breakdown">
          <div>
            <span>Итого по заявке (10/10)</span>
            <strong className="tabular-nums">{formatRubles(totalKopecks)}</strong>
          </div>
          <div>
            <span>
              Оплачено по счёту v1 <b>{invoice.number}</b>
            </span>
            <strong className="tabular-nums">{formatRubles(paidKopecks)}</strong>
          </div>
          <div className="payment-breakdown__due">
            <span>К доплате · счёт v2</span>
            <strong className="tabular-nums">{formatRubles(totalKopecks - paidKopecks)}</strong>
          </div>
        </div>
      )}
      <div className="summary-panel__divider" />
      <div className="invoice-head">
        <div>
          <span className="eyebrow">Счёт</span>
          <strong className="invoice-number">{invoice.number}</strong>
        </div>
        <span className={`status-badge status-badge--${badgeTone}`}>
          {invoiceAvailable ? paymentLabel : 'Не сформирован'}
        </span>
      </div>
      {isFullDemo && (
        <p className="pdf-version-note">
          Учебный PDF {invoice.number} зафиксирован на исходные 9 позиций (
          {formatRubles(sourceTotalKopecks)}). В production при оценке 10-й позиции формируется счёт
          v2.
        </p>
      )}
      {invoiceAvailable ? (
        <>
          <a
            className="button button--primary button--wide"
            href={invoiceHref}
            download={invoice.filename}
          >
            <Download size={16} aria-hidden="true" /> Скачать PDF-счёт
          </a>
          <button type="button" className="button button--outline button--wide" onClick={onPreview}>
            Открыть предпросмотр
          </button>
          <p className="training-note">Учебный счёт, не для реальных платежей</p>
        </>
      ) : (
        <p className="muted-copy">Счёт станет доступен после подбора хотя бы одной позиции.</p>
      )}
      <div className="summary-panel__divider" />
      <div className="utility-actions">
        <button type="button" className="utility-button" onClick={onCopyBrief}>
          <Clipboard size={15} aria-hidden="true" /> Сводка для руководителя / согласования
        </button>
        <button type="button" className="utility-button" onClick={onCsv}>
          Экспорт спецификации (CSV)
        </button>
        <button type="button" className="utility-button" onClick={onPrint}>
          <Printer size={15} aria-hidden="true" /> Печать
        </button>
      </div>
    </aside>
  );
}
