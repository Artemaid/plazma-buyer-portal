import { Truck } from 'lucide-react';
import type { ShipmentWave, ShipmentWaveKey } from '../domain/types';
import { pluralizePositions } from '../domain/calculations';
import { formatRublesCompact } from '../utils/format';

interface ShipmentSummaryProps {
  waves: ShipmentWave[];
  pendingCount: number;
  activeWave: ShipmentWaveKey;
  onSelectWave: (wave: ShipmentWaveKey) => void;
}
export function ShipmentSummary({
  waves,
  pendingCount,
  activeWave,
  onSelectWave,
}: ShipmentSummaryProps) {
  const cards = [
    ...waves,
    ...(pendingCount > 0
      ? [
          {
            key: 'pending' as const,
            label: 'Уточняется',
            detail: 'после подбора',
            count: pendingCount,
            totalKopecks: 0,
          },
        ]
      : []),
  ];
  return (
    <section className="surface-card shipment-card" aria-labelledby="shipment-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Логистика</div>
          <h2 id="shipment-title">Сводка по срокам отгрузки</h2>
        </div>
        <Truck size={20} aria-hidden="true" className="section-heading__icon" />
      </div>
      <div className="wave-grid">
        {cards.map((wave) => (
          <button
            type="button"
            className={`wave ${wave.key === 'pending' ? 'wave--pending' : ''} ${activeWave === wave.key ? 'is-active' : ''}`}
            key={wave.key}
            aria-pressed={activeWave === wave.key}
            onClick={() => onSelectWave(activeWave === wave.key ? 'all' : wave.key)}
          >
            <div className="wave__line">
              <span className="wave__dot" /> <strong>{wave.label}</strong>
            </div>
            <div className="wave__meta">
              <span>
                {wave.count} {pluralizePositions(wave.count)}
              </span>
              {wave.key !== 'pending' && (
                <span className="tabular-nums">{formatRublesCompact(wave.totalKopecks)}</span>
              )}
            </div>
            <small>{wave.detail}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
