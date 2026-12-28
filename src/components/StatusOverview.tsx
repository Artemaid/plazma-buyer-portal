import { Check, Circle, Download } from 'lucide-react';
import type { DemoScenario, Order } from '../domain/types';
import {
  STATUS_ORDER,
  STATUS_VIEWS,
  selectionProgressForStatus,
  stageProgressForStatus,
  itemsForStatus,
} from '../domain/statusMachine';
import { countMatched } from '../domain/calculations';

interface StatusOverviewProps {
  order: Order;
  status: DemoScenario;
  onChange: (status: DemoScenario) => void;
  onApprove: () => void;
  approvalConfirmed: boolean;
  approvalPending: boolean;
}

export function StatusOverview({
  order,
  status,
  onChange,
  onApprove,
  approvalConfirmed,
  approvalPending,
}: StatusOverviewProps) {
  const view = STATUS_VIEWS[status];
  const activeIndex = STATUS_ORDER.indexOf(view.processingStatus);
  const stageProgress = stageProgressForStatus(status);
  const selectionProgress = selectionProgressForStatus(order, status);
  const matchedCount = countMatched(itemsForStatus(order, status));
  const isPaid = view.paymentStatus === 'paid';
  return (
    <section className="status-card" aria-labelledby="status-title">
      <div className="status-card__topline">
        <div>
          <div className="eyebrow">Процесс заявки</div>
          <h2 id="status-title">{view.label}</h2>
          <p>{view.description}</p>
        </div>
        <div className="status-card__metrics">
          <div className="metric-pill metric-pill--selection">
            <span className="metric-pill__label">Подобрано</span>
            <strong className="tabular-nums">
              {matchedCount}/{order.totalCount}
            </strong>
            <span className="metric-mini-track">
              <span style={{ width: `${selectionProgress}%` }} />
            </span>
          </div>
          <div
            className={`metric-pill metric-pill--${isPaid ? 'success' : view.paymentStatus === 'partial_paid' ? 'amber' : 'neutral'}`}
          >
            <span className="metric-pill__label">Оплата</span>
            <strong>{view.paymentLabel}</strong>
          </div>
        </div>
      </div>
      <div className="progress-track" aria-label={`Этап обработки ${stageProgress}%`}>
        <span style={{ width: `${stageProgress}%` }} />
      </div>
      <ol className="status-steps">
        {STATUS_ORDER.map((id, index) => {
          const reached = index <= activeIndex;
          const current = id === view.processingStatus;
          return (
            <li
              key={id}
              className={`${reached ? 'is-reached' : ''} ${current ? 'is-current' : ''}`}
            >
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={current ? 'step' : undefined}
              >
                <span className="status-step__icon">
                  {reached ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Circle size={12} aria-hidden="true" />
                  )}
                </span>
                <span className="status-step__text">
                  <b>{STATUS_VIEWS[id].shortLabel}</b>
                  <small>{index + 1}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className={`next-action next-action--${view.actionTone}`}>
        <div>
          <span className="eyebrow">Что дальше</span>
          <strong>{view.actionLabel}</strong>
        </div>
        <div className="next-action__right">
          <span className="next-action__state">
            {isPaid
              ? 'Оплата подтверждена'
              : status === 'partial_paid'
                ? `Оплачено ${order.processedCount}/${order.totalCount} · требуется доплата`
                : view.paymentLabel}
          </span>
          {status === 'matching' && (
            <a
              className="button button--primary button--compact"
              href={`${import.meta.env.BASE_URL}invoice-demo.pdf`}
              download="invoice-demo.pdf"
            >
              <Download size={14} aria-hidden="true" /> Скачать предварительный счёт
            </a>
          )}
          {(status === 'ready_for_approval' || status === 'partial_paid') && (
            <button
              type="button"
              className="button button--primary button--compact"
              onClick={onApprove}
              disabled={approvalPending || approvalConfirmed}
            >
              {approvalConfirmed
                ? 'Согласовано ✓'
                : approvalPending
                  ? 'Согласование…'
                  : 'Согласовать подбор'}
            </button>
          )}
        </div>
      </div>
      {view.isDemoEstimate && (
        <p className="demo-note">
          <span aria-hidden="true">i</span> 10-я позиция показана с учебной оценкой только для
          демонстрации. В исходном заказе она ожидает подбора.
        </p>
      )}
    </section>
  );
}
