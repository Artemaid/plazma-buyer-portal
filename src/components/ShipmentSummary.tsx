import { Truck } from 'lucide-react';
import type { ShipmentWave } from '../domain/types';
import { formatRublesCompact } from '../utils/format';

export function ShipmentSummary({ waves, pendingCount }: { waves: ShipmentWave[]; pendingCount: number }) {
  return (
    <section className="surface-card shipment-card" aria-labelledby="shipment-title">
      <div className="section-heading"><div><div className="eyebrow">Логистика</div><h2 id="shipment-title">Сводка по срокам отгрузки</h2></div><Truck size={20} aria-hidden="true" className="section-heading__icon" /></div>
      <div className="wave-grid">
        {waves.map((wave) => (
          <div className="wave" key={wave.label}>
            <div className="wave__line"><span className="wave__dot" /> <strong>{wave.label}</strong></div>
            <div className="wave__meta">{wave.count} позиций <span className="tabular-nums">{formatRublesCompact(wave.totalKopecks)}</span></div>
            <small>{wave.detail}</small>
          </div>
        ))}
        {pendingCount > 0 && <div className="wave wave--pending"><div className="wave__line"><span className="wave__dot" /> <strong>Уточняется</strong></div><div className="wave__meta">{pendingCount} позиция</div><small>после подбора</small></div>}
      </div>
    </section>
  );
}
