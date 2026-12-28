import { History } from 'lucide-react';
import type { DemoScenario, Order } from '../domain/types';
import { eventsForStatus, type OrderEvent } from '../domain/events';

export function EventTimeline({
  status,
  order,
  extraEvents = [],
}: {
  status: DemoScenario;
  order: Order;
  extraEvents?: OrderEvent[];
}) {
  const generatedEvents = eventsForStatus(order, status);
  const seenEventKeys = new Set(generatedEvents.map((event) => event.eventKey));
  const events = [
    ...generatedEvents,
    ...extraEvents.filter((event) => {
      if (seenEventKeys.has(event.eventKey)) return false;
      seenEventKeys.add(event.eventKey);
      return true;
    }),
  ];
  return (
    <section className="surface-card timeline-card" aria-labelledby="timeline-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Хронология заявки</div>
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
