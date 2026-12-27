import { X } from 'lucide-react';
import type { ProcessingStatus } from '../domain/types';
import { STATUS_ORDER, STATUS_VIEWS } from '../domain/statusMachine';

export function StatusMapModal({ open, onClose, activeStatus }: { open: boolean; onClose: () => void; activeStatus: ProcessingStatus }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="map-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal__head"><div><div className="eyebrow">Для проверяющего</div><h2 id="map-title">Схема статусов и переходов</h2></div><button className="icon-button" type="button" aria-label="Закрыть" onClick={onClose}><X size={18} /></button></div>
        <p className="modal__intro">Обработка заявки и оплата идут в двух независимых контурах. Покупатель всегда видит, где находится заказ и требуется ли от него шаг.</p>
        <ol className="map-list">
          {STATUS_ORDER.map((id, index) => <li key={id} className={id === activeStatus ? 'is-active' : ''}><span className="map-list__number">{index + 1}</span><div><strong>{STATUS_VIEWS[id].label}</strong><p>{STATUS_VIEWS[id].description}</p><small>{STATUS_VIEWS[id].paymentLabel} · {STATUS_VIEWS[id].actionLabel}</small></div>{index < STATUS_ORDER.length - 1 && <span className="map-list__arrow" aria-hidden="true">↓</span>}</li>)}
        </ol>
        <div className="modal__foot"><span className="demo-chip">Учебная оценка 10-й позиции включается с этапа «Готово к оплате»</span><button className="button button--primary" type="button" onClick={onClose}>Понятно</button></div>
      </div>
    </div>
  );
}
