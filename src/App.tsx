import { Clipboard, ShieldCheck } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import orderData from './data/order.json';
import { DemoModeBar } from './components/DemoModeBar';
import { ItemList } from './components/ItemList';
import { PayerCard } from './components/PayerCard';
import { ShipmentSummary } from './components/ShipmentSummary';
import { StatusMapModal } from './components/StatusMapModal';
import { StatusOverview } from './components/StatusOverview';
import { SummaryPanel } from './components/SummaryPanel';
import { buildShipmentWaves, countMatched, sumMatchedKopecks } from './domain/calculations';
import { itemsForStatus, STATUS_VIEWS } from './domain/statusMachine';
import type { Order, ProcessingStatus } from './domain/types';
import { itemsToCsv, downloadText } from './utils/csv';

const order = orderData as Order;

function App() {
  const [status, setStatus] = useState<ProcessingStatus>('matching');
  const [mapOpen, setMapOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [highlightPending, setHighlightPending] = useState(false);
  const pendingRef = useRef<HTMLDivElement | null>(null);
  const currentView = STATUS_VIEWS[status];
  const items = useMemo(() => itemsForStatus(order, status), [status]);
  const totalKopecks = sumMatchedKopecks(items);
  const matchedCount = countMatched(items);
  const waves = buildShipmentWaves(items);

  function scrollToPending() {
    pendingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightPending(true);
    window.setTimeout(() => setHighlightPending(false), 1800);
  }

  function reset() {
    setStatus('matching');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function exportCsv() {
    downloadText(itemsToCsv(items), `specification-${order.number}.csv`, 'text/csv;charset=utf-8');
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand"><span className="brand-mark">A</span><span><b>AverDoc</b><small>кабинет покупателя</small></span></div>
        <div className="header-meta"><span className="secure-label"><ShieldCheck size={15} aria-hidden="true" /> Защищённый просмотр</span><span className="training-chip">Учебный прототип</span></div>
      </header>

      <main className="page-content">
        <div className="order-intro">
          <div>
            <div className="eyebrow">Заявка от 19 декабря 2026</div>
            <div className="order-title-row"><h1>Заявка <span className="tabular-nums">№{order.number}</span></h1><button className="copy-order" type="button" onClick={() => navigator.clipboard.writeText(order.number)}><Clipboard size={15} aria-hidden="true" /> Скопировать номер</button></div>
            <p className="intro-copy">Снабжение для наружной канализации · {order.totalCount} позиций</p>
          </div>
          <div className="order-status-chip"><span className={`status-dot status-dot--${currentView.actionTone}`} /> {currentView.shortLabel}</div>
        </div>

        <DemoModeBar status={status} onChange={setStatus} onReset={reset} onOpenMap={() => setMapOpen(true)} />
        <StatusOverview order={order} status={status} onChange={setStatus} />

        <div className="workspace-grid">
          <div className="workspace-main">
            <PayerCard payer={order.payer} />
            <ShipmentSummary waves={waves} pendingCount={order.totalCount - matchedCount} />
            <div className={highlightPending ? 'pending-highlight' : ''}>
              <ItemList items={items} onPendingRef={(element) => { pendingRef.current = element; }} />
            </div>
          </div>
          <div className="workspace-rail">
            <SummaryPanel totalKopecks={totalKopecks} matchedCount={matchedCount} totalCount={order.totalCount} invoice={order.invoice} status={status} invoiceAvailable={currentView.invoiceAvailable} paymentLabel={currentView.paymentLabel} onScrollPending={scrollToPending} onPreview={() => setPreviewOpen(true)} onCsv={exportCsv} onPrint={() => window.print()} />
            <div className="rail-note"><strong>Подсказка снабженцу</strong><p>Предварительный счёт можно скачать уже сейчас. Цена изменится только после подбора 10-й позиции.</p></div>
          </div>
        </div>
      </main>

      <footer className="app-footer"><span>Учебные реквизиты и документы · AverDoc prototype</span><span>Все суммы в интерфейсе считаются в целых копейках</span></footer>

      <StatusMapModal open={mapOpen} onClose={() => setMapOpen(false)} activeStatus={status} />
      {previewOpen && <div className="modal-backdrop" role="presentation" onMouseDown={() => setPreviewOpen(false)}><div className="pdf-modal" role="dialog" aria-modal="true" aria-label="Предпросмотр PDF-счёта" onMouseDown={(event) => event.stopPropagation()}><div className="modal__head"><div><div className="eyebrow">Предпросмотр</div><h2>Счёт {order.invoice.number}</h2></div><button className="icon-button" type="button" aria-label="Закрыть" onClick={() => setPreviewOpen(false)}>×</button></div><iframe title="Предпросмотр учебного PDF-счёта" src={`${import.meta.env.BASE_URL}invoice-demo.pdf`} /></div></div>}
    </div>
  );
}

export default App;
