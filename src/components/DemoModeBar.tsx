import { FlaskConical, GitBranch, RotateCcw } from 'lucide-react';
import type { ProcessingStatus } from '../domain/types';
import { STATUS_ORDER, STATUS_VIEWS } from '../domain/statusMachine';

interface DemoModeBarProps {
  status: ProcessingStatus;
  onChange: (status: ProcessingStatus) => void;
  onReset: () => void;
  onOpenMap: () => void;
}

export function DemoModeBar({ status, onChange, onReset, onOpenMap }: DemoModeBarProps) {
  return (
    <section className="demo-bar" aria-labelledby="demo-title">
      <div className="demo-bar__heading">
        <div className="eyebrow"><FlaskConical size={14} aria-hidden="true" /> Демо-режим прототипа</div>
        <h2 id="demo-title">Проверка сценариев</h2>
        <p>Переключай этапы, чтобы увидеть, как меняются сумма, действия и доступность счёта.</p>
      </div>
      <div className="demo-bar__controls">
        <label className="select-wrap">
          <span className="sr-only">Сценарий статуса</span>
          <select value={status} onChange={(event) => onChange(event.target.value as ProcessingStatus)}>
            {STATUS_ORDER.map((id) => <option key={id} value={id}>{STATUS_VIEWS[id].label}</option>)}
          </select>
        </label>
        <button className="button button--subtle" type="button" onClick={onReset}>
          <RotateCcw size={15} aria-hidden="true" /> Сбросить 9/10
        </button>
        <button className="button button--ghost" type="button" onClick={onOpenMap}>
          <GitBranch size={15} aria-hidden="true" /> Схема переходов
        </button>
      </div>
    </section>
  );
}
