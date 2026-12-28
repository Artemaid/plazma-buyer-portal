import { FlaskConical, GitBranch, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { DemoScenario } from '../domain/types';
import type { ApiMode } from '../api/client';
import { DEMO_SCENARIOS, STATUS_VIEWS } from '../domain/statusMachine';

interface DemoModeBarProps {
  status: DemoScenario;
  onChange: (status: DemoScenario) => void;
  onReset: () => void;
  onOpenMap: () => void;
  apiMode: ApiMode;
}

export function DemoModeBar({ status, onChange, onReset, onOpenMap, apiMode }: DemoModeBarProps) {
  const [expanded, setExpanded] = useState(() =>
    typeof window === 'undefined' ? true : !window.matchMedia('(max-width: 768px)').matches,
  );
  const activeLabel =
    status === 'partial_paid' ? 'Оплата 9/10 · доплата' : STATUS_VIEWS[status].shortLabel;
  return (
    <section className="demo-bar" aria-labelledby="demo-title">
      <button
        className="demo-bar__toggle"
        type="button"
        aria-expanded={expanded}
        aria-controls="demo-bar-controls"
        onClick={() => setExpanded((value) => !value)}
      >
        Сценарии прототипа · {activeLabel} {expanded ? '▴' : '▾'}
      </button>
      <div className="demo-bar__heading">
        <div className="eyebrow">
          <FlaskConical size={14} aria-hidden="true" /> Демо-режим прототипа
        </div>
        <h2 id="demo-title">Проверка сценариев</h2>
        <p>Выберите этап, чтобы проверить сумму, действия и доступность счёта.</p>
      </div>
      <div id="demo-bar-controls" className={`demo-bar__body ${expanded ? 'is-expanded' : ''}`}>
        <div className="demo-bar__controls">
          <div className="scenario-pills" role="group" aria-label="Сценарии статуса">
            {DEMO_SCENARIOS.map((id) => (
              <button
                key={id}
                type="button"
                className={`scenario-pill ${status === id ? 'is-active' : ''}`}
                aria-pressed={status === id}
                onClick={() => onChange(id)}
              >
                {id === 'partial_paid' ? 'Оплата 9/10 · доплата' : STATUS_VIEWS[id].shortLabel}
              </button>
            ))}
          </div>
          <button className="button button--subtle" type="button" onClick={onReset}>
            <RotateCcw size={15} aria-hidden="true" /> Сбросить 9/10
          </button>
          <button className="button button--ghost" type="button" onClick={onOpenMap}>
            <GitBranch size={15} aria-hidden="true" /> Схема переходов
          </button>
        </div>
        <small className="demo-source-note">Источник данных · {apiMode}</small>
      </div>
    </section>
  );
}
