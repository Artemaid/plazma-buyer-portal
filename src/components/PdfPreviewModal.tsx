import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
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
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open]);
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="pdf-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Предпросмотр PDF-счёта"
        ref={dialogRef}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <div className="eyebrow">Предпросмотр</div>
            <h2>Счёт {order.invoice.number}</h2>
          </div>
          <button
            ref={closeButtonRef}
            className="icon-button"
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="invoice-tabs" role="tablist" aria-label="Содержимое окна счёта">
          <button
            type="button"
            role="tab"
            id="pdf-preview-tab-pdf"
            aria-controls="pdf-preview-panel"
            aria-selected={previewTab === 'pdf'}
            className={previewTab === 'pdf' ? 'is-active' : ''}
            onClick={() => onTabChange('pdf')}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') {
                event.preventDefault();
                onTabChange('reconciliation');
                document.getElementById('pdf-preview-tab-reconciliation')?.focus();
              }
            }}
          >
            PDF-счёт
          </button>
          <button
            type="button"
            role="tab"
            id="pdf-preview-tab-reconciliation"
            aria-controls="pdf-preview-panel"
            aria-selected={previewTab === 'reconciliation'}
            className={previewTab === 'reconciliation' ? 'is-active' : ''}
            onClick={() => onTabChange('reconciliation')}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') {
                event.preventDefault();
                onTabChange('pdf');
                document.getElementById('pdf-preview-tab-pdf')?.focus();
              }
            }}
          >
            Сверка счёта vs спецификация
          </button>
        </div>
        {previewTab === 'pdf' ? (
          <div
            role="tabpanel"
            id="pdf-preview-panel"
            aria-labelledby="pdf-preview-tab-pdf"
            tabIndex={0}
          >
            <iframe
              title="Предпросмотр учебного PDF-счёта"
              src={`${import.meta.env.BASE_URL}invoice-demo.pdf`}
            />
          </div>
        ) : (
          <div
            role="tabpanel"
            id="pdf-preview-panel"
            aria-labelledby="pdf-preview-tab-reconciliation"
            tabIndex={0}
          >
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
          </div>
        )}
      </div>
    </div>
  );
}
