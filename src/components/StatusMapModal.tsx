import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { DemoScenario, Order } from '../domain/types';
import { itemsForStatus, STATUS_ORDER, STATUS_VIEWS } from '../domain/statusMachine';
import { sumMatchedKopecks } from '../domain/calculations';
import { formatRubles } from '../utils/format';

export function StatusMapModal({
  open,
  onClose,
  activeStatus,
  order,
}: {
  open: boolean;
  onClose: () => void;
  activeStatus: DemoScenario;
  order: Order;
}) {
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
  const fullTotal = sumMatchedKopecks(itemsForStatus(order, 'ready_for_approval'));
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-title"
        ref={dialogRef}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <div className="eyebrow">Для проверяющего</div>
            <h2 id="map-title">Схема статусов и переходов</h2>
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
        <p className="modal__intro">
          Обработка заявки и оплата идут в двух независимых контурах. Покупатель всегда видит, где
          находится заказ и требуется ли от него шаг.
        </p>
        <ol className="map-list">
          {STATUS_ORDER.map((id, index) => (
            <li
              key={id}
              className={STATUS_VIEWS[activeStatus].processingStatus === id ? 'is-active' : ''}
            >
              <span className="map-list__number">{index + 1}</span>
              <div>
                <strong>{STATUS_VIEWS[id].label}</strong>
                <p>{STATUS_VIEWS[id].description}</p>
                <small>
                  {STATUS_VIEWS[id].paymentLabel} · {STATUS_VIEWS[id].actionLabel}
                </small>
              </div>
              {index < STATUS_ORDER.length - 1 && (
                <span className="map-list__arrow" aria-hidden="true">
                  ↓
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className={`branch-callout ${activeStatus === 'partial_paid' ? 'is-active' : ''}`}>
          <span className="branch-callout__tag">Развилка после оплаты</span>
          <strong>
            Оплачено {order.processedCount}/{order.totalCount} · требуется доплата
          </strong>
          <p>
            Счёт v1 на {formatRubles(order.totalKopecks)} оплачен. После подбора новых позиций
            формируется счёт v2, к доплате{' '}
            {formatRubles(Math.max(fullTotal - order.totalKopecks, 0))}.
          </p>
        </div>
        <div className="modal__foot">
          <span className="demo-chip">Учебные значения видны только в демо-режиме</span>
          <button className="button button--primary" type="button" onClick={onClose}>
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
}
