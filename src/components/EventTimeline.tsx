import { History } from 'lucide-react';
import type { DemoScenario } from '../domain/types';
import { eventsForStatus } from '../domain/events';

export function EventTimeline({ status }: { status: DemoScenario }) {
  return <section className="surface-card timeline-card" aria-labelledby="timeline-title"><div className="section-heading"><div><div className="eyebrow">Audit trail</div><h2 id="timeline-title">История событий заявки</h2></div><History size={20} aria-hidden="true" className="section-heading__icon" /></div><ol className="timeline-list">{eventsForStatus(status).map((event) => <li key={`${event.label}-${event.detail}`}><span className="timeline-marker" /><div><small>{event.label}</small><strong>{event.detail}</strong></div></li>)}</ol></section>;
}
