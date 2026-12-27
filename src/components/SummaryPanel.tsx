import { AlertCircle, Download, FileText, Printer } from 'lucide-react';
import type { Invoice, ProcessingStatus } from '../domain/types';
import { formatRubles } from '../utils/format';

interface SummaryPanelProps {
  totalKopecks: number;
  matchedCount: number;
  totalCount: number;
  invoice: Invoice;
  status: ProcessingStatus;
  invoiceAvailable: boolean;
  paymentLabel: string;
  onScrollPending: () => void;
  onPreview: () => void;
  onCsv: () => void;
  onPrint: () => void;
}

export function SummaryPanel({ totalKopecks, matchedCount, totalCount, invoice, status, invoiceAvailable, paymentLabel, onScrollPending, onPreview, onCsv, onPrint }: SummaryPanelProps) {
  const isPending = matchedCount < totalCount;
  const invoiceHref = `${import.meta.env.BASE_URL}invoice-demo.pdf`;
  return (
    <aside className="summary-panel" aria-labelledby="summary-title">
      <div className="summary-panel__label"><FileText size={15} aria-hidden="true" /> Итог заявки</div>
      <h2 id="summary-title" className="summary-total tabular-nums">{status === 'received' ? 'Пока нет суммы' : formatRubles(totalKopecks)}</h2>
      <p className="summary-caption">по {matchedCount} из {totalCount} подобранным позициям{status === 'received' ? ' пока ничего не оценено' : ''}</p>
      {isPending && status !== 'received' && (
        <button type="button" className="pending-callout" onClick={onScrollPending}>
          <AlertCircle size={16} aria-hidden="true" />
          <span><b>1 позиция ожидает подбора</b><small>Итог изменится после оценки</small></span>
        </button>
      )}
      {status === 'received' && <div className="empty-total">Стоимость появится после подбора позиций</div>}

      <div className="summary-panel__divider" />
      <div className="invoice-head">
        <div>
          <span className="eyebrow">Счёт</span>
          <strong>{invoice.number}</strong>
        </div>
        <span className={`status-badge ${invoiceAvailable ? 'status-badge--amber' : 'status-badge--muted'}`}>{invoiceAvailable ? paymentLabel : 'Не сформирован'}</span>
      </div>
      {invoiceAvailable ? (
        <>
          <a className="button button--primary button--wide" href={invoiceHref} download={invoice.filename}>
            <Download size={16} aria-hidden="true" /> Скачать PDF-счёт
          </a>
          <button type="button" className="button button--outline button--wide" onClick={onPreview}>Открыть предпросмотр</button>
          <p className="training-note">Учебный счёт, не для реальных платежей</p>
        </>
      ) : <p className="muted-copy">Счёт станет доступен после подбора хотя бы одной позиции.</p>}

      <div className="summary-panel__divider" />
      <div className="utility-actions">
        <button type="button" className="utility-button" onClick={onCsv}>Экспорт спецификации (CSV)</button>
        <button type="button" className="utility-button" onClick={onPrint}><Printer size={15} aria-hidden="true" /> Печать</button>
      </div>
    </aside>
  );
}
