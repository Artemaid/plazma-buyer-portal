import { X } from 'lucide-react';
import type { DemoScenario, Order, OrderItem } from '../domain/types';
import { InvoiceReconciliation } from './InvoiceReconciliation';

export type PdfPreviewTab = 'pdf' | 'reconciliation';

interface PdfPreviewModalProps {
  open: boolean;
  order: Order;
  staticOrder: Order;
  items: OrderItem[];
  currentTotalKopecks: number;
  status: DemoScenario;
  previewTab: PdfPreviewTab;
  onTabChange: (tab: PdfPreviewTab) => void;
  onClose: () => void;
  onOpenV2: () => void;
}

export function PdfPreviewModal({
  open,
  order,
  staticOrder,
  items,
  currentTotalKopecks,
  status,
  previewTab,
  onTabChange,
  onClose,
  onOpenV2,
}: PdfPreviewModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="pdf-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Предпросмотр PDF-счёта"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <div className="eyebrow">Предпросмотр</div>
            <h2>Счёт {order.invoice.number}</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Закрыть" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="invoice-tabs" role="tablist" aria-label="Содержимое окна счёта">
          <button
            type="button"
            role="tab"
            aria-selected={previewTab === 'pdf'}
            className={previewTab === 'pdf' ? 'is-active' : ''}
            onClick={() => onTabChange('pdf')}
          >
            PDF-счёт
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={previewTab === 'reconciliation'}
            className={previewTab === 'reconciliation' ? 'is-active' : ''}
            onClick={() => onTabChange('reconciliation')}
          >
            Сверка счёта vs спецификация
          </button>
        </div>
        {previewTab === 'pdf' ? (
          <iframe
            title="Предпросмотр учебного PDF-счёта"
            src={`${import.meta.env.BASE_URL}invoice-demo.pdf`}
          />
        ) : (
          <InvoiceReconciliation
            invoice={order.invoice}
            pdfItems={staticOrder.items.filter((item) => item.status === 'matched')}
            currentItems={items}
            pdfTotalKopecks={staticOrder.totalKopecks}
            currentTotalKopecks={currentTotalKopecks}
            v2Variant={
              status === 'partial_paid' || status === 'ready_for_approval' ? status : undefined
            }
            onOpenV2={onOpenV2}
          />
        )}
      </div>
    </div>
  );
}
