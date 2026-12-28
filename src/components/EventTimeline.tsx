import { History } from 'lucide-react';
import type { DemoScenario } from '../domain/types';
import { eventsForStatus, type OrderEvent } from '../domain/events';

export function EventTimeline({
  status,
  extraEvents = [],
}: {
  status: DemoScenario;
  extraEvents?: OrderEvent[];
}) {
  const generatedEvents = eventsForStatus(status);
  const events = [
    ...generatedEvents,
    ...extraEvents
      .filter((event) => !(status === 'received' && event.label === 'Этап 2'))
      .filter((event) => !generatedEvents.some((generated) => generated.detail === event.detail)),
  ];
  return (
    <section className="surface-card timeline-card" aria-labelledby="timeline-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Audit trail</div>
          <h2 id="timeline-title">История событий заявки</h2>
        </div>
        <History size={20} aria-hidden="true" className="section-heading__icon" />
      </div>
      <ol className="timeline-list">
        {events.map((event) => (
          <li key={event.id}>
            <span className="timeline-marker" />
            <div>
              <small>{event.label}</small>
              <strong>{event.detail}</strong>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
