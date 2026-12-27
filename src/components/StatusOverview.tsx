import { Check, Circle } from 'lucide-react';
import type { Order, ProcessingStatus } from '../domain/types';
import { STATUS_ORDER, STATUS_VIEWS, progressForStatus } from '../domain/statusMachine';

interface StatusOverviewProps {
  order: Order;
  status: ProcessingStatus;
  onChange: (status: ProcessingStatus) => void;
}

export function StatusOverview({ order, status, onChange }: StatusOverviewProps) {
  const activeIndex = STATUS_ORDER.indexOf(status);
  const view = STATUS_VIEWS[status];
  const progress = progressForStatus(order, status);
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
          <div className="metric-pill">
            <span className="metric-pill__label">Подобрано</span>
            <strong className="tabular-nums">{view.matchedCount}/{order.totalCount}</strong>
          </div>
          <div className={`metric-pill metric-pill--${isPaid ? 'success' : 'neutral'}`}>
            <span className="metric-pill__label">Оплата</span>
            <strong>{view.paymentLabel}</strong>
          </div>
        </div>
      </div>

      <div className="progress-track" aria-label={`Прогресс подбора ${progress}%`}>
        <span style={{ width: `${progress}%` }} />
      </div>

      <ol className="status-steps">
        {STATUS_ORDER.map((id, index) => {
          const reached = index <= activeIndex;
          const current = id === status;
          return (
            <li key={id} className={`${reached ? 'is-reached' : ''} ${current ? 'is-current' : ''}`}>
              <button type="button" onClick={() => onChange(id)} aria-current={current ? 'step' : undefined}>
                <span className="status-step__icon">{reached ? <Check size={14} aria-hidden="true" /> : <Circle size={12} aria-hidden="true" />}</span>
                <span className="status-step__text"><b>{STATUS_VIEWS[id].shortLabel}</b><small>{index + 1}</small></span>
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
        <span className="next-action__state">{isPaid ? 'Оплата подтверждена' : view.paymentLabel}</span>
      </div>
      {view.isDemoEstimate && (
        <p className="demo-note"><span aria-hidden="true">i</span> 10-я позиция показана с учебной оценкой только для демонстрации. В исходном заказе она ожидает подбора.</p>
      )}
    </section>
  );
}
