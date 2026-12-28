import { Clipboard, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import orderData from './data/order.json';
import { DemoModeBar } from './components/DemoModeBar';
import { EventTimeline } from './components/EventTimeline';
import { ItemList } from './components/ItemList';
import { PayerCard } from './components/PayerCard';
import { PdfPreviewModal, type PdfPreviewTab } from './components/PdfPreviewModal';
import { ShipmentSummary } from './components/ShipmentSummary';
import { StatusMapModal } from './components/StatusMapModal';
import { StatusOverview } from './components/StatusOverview';
import { SummaryPanel } from './components/SummaryPanel';
import { approveLiveOrder, loadLiveOrder, type ApiMode } from './api/client';
import {
  buildShipmentWaves,
  countMatched,
  paidKopecksForStatus,
  sumMatchedKopecks,
} from './domain/calculations';
import type { OrderEvent } from './domain/events';
import { DEMO_SCENARIOS, itemsForStatus, STATUS_VIEWS } from './domain/statusMachine';
import type { DemoScenario, Order, ShipmentWaveKey } from './domain/types';
import { copyToClipboard } from './utils/clipboard';
import { downloadText, itemsToCsv } from './utils/csv';
import { formatRubles } from './utils/format';
import { buildExecutiveBrief } from './utils/executiveBrief';
import { openInvoiceV2PrintWindow } from './utils/invoiceV2';

const staticOrder = orderData as Order;

const SHIPMENT_WAVES: ShipmentWaveKey[] = ['all', '2-3', '5-7', 'pending'];

function readDemoQuery(): { status: DemoScenario; wave: ShipmentWaveKey } {
  if (typeof window === 'undefined') return { status: 'matching', wave: 'all' };
  const params = new URLSearchParams(window.location.search);
  const requestedStatus = params.get('scenario') as DemoScenario | null;
  const requestedWave = params.get('wave') as ShipmentWaveKey | null;
  return {
    status:
      requestedStatus && DEMO_SCENARIOS.includes(requestedStatus) ? requestedStatus : 'matching',
    wave: requestedWave && SHIPMENT_WAVES.includes(requestedWave) ? requestedWave : 'all',
  };
}

function hasScenarioQuery(): boolean {
  return (
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('scenario')
  );
}

function App() {
  const [status, setStatus] = useState<DemoScenario>(() => readDemoQuery().status);
  const [demoPreviewMode, setDemoPreviewMode] = useState(() => hasScenarioQuery());
  const [mapOpen, setMapOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [highlightPending, setHighlightPending] = useState(false);
  const [activeWave, setActiveWave] = useState<ShipmentWaveKey>(() => readDemoQuery().wave);
  const [resetSignal, setResetSignal] = useState(0);
  const [toast, setToast] = useState('');
  const [orderCopied, setOrderCopied] = useState(false);
  const [order, setOrder] = useState<Order>(staticOrder);
  const [apiMode, setApiMode] = useState<ApiMode>('Static JSON');
  const [serverEvents, setServerEvents] = useState<OrderEvent[]>([]);
  const [localEvents, setLocalEvents] = useState<OrderEvent[]>([]);
  const [approvalPending, setApprovalPending] = useState(false);
  const [approvalConfirmed, setApprovalConfirmed] = useState(false);
  const [previewTab, setPreviewTab] = useState<PdfPreviewTab>('pdf');
  const pendingRef = useRef<HTMLDivElement | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);
  const orderCopiedTimeoutRef = useRef<number | null>(null);
  const currentView = STATUS_VIEWS[status];
  const items = useMemo(() => itemsForStatus(order, status), [order, status]);
  const totalKopecks = sumMatchedKopecks(items);
  const matchedCount = countMatched(items);
  const waves = buildShipmentWaves(items);
  const paymentLabel =
    status === 'partial_paid'
      ? `Оплачено ${order.processedCount}/${order.totalCount} · требуется доплата`
      : currentView.paymentLabel;

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
      if (highlightTimeoutRef.current !== null) window.clearTimeout(highlightTimeoutRef.current);
      if (orderCopiedTimeoutRef.current !== null)
        window.clearTimeout(orderCopiedTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadLiveOrder(staticOrder.number).then((payload) => {
      if (cancelled || !payload) return;
      setOrder(payload.order);
      setApiMode('Live REST API + SQLite');
      if (!demoPreviewMode) setStatus(payload.order.processingStatus);
      setApprovalConfirmed(payload.events.some((event) => event.eventKey === 'approved'));
      setServerEvents(
        payload.events.map((event) => ({
          id: `server-${event.id}`,
          eventKey: event.eventKey,
          label:
            event.eventKey === 'approved'
              ? 'Согласование'
              : event.eventKey === 'received'
                ? 'Этап 1'
                : 'Этап 2',
          detail: event.detail,
        })),
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function syncFromLocation() {
      const next = readDemoQuery();
      setStatus(next.status);
      setActiveWave(next.wave);
      setDemoPreviewMode(hasScenarioQuery());
      setResetSignal((value) => value + 1);
    }
    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, []);

  useEffect(() => {
    if (!demoPreviewMode) return;
    const params = new URLSearchParams();
    if (status !== 'matching') params.set('scenario', status);
    if (activeWave !== 'all') params.set('wave', activeWave);
    const search = params.toString();
    const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) window.history.replaceState(null, '', nextUrl);
  }, [activeWave, demoPreviewMode, status]);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMapOpen(false);
        setPreviewOpen(false);
        return;
      }
      const target = event.target as HTMLElement | null;
      const isTextField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'TEXTAREA';
      if (event.key === '/' && !isTextField && !target?.isContentEditable) {
        event.preventDefault();
        document.getElementById('item-search')?.focus();
      }
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  function announce(message: string) {
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    setToast(message);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast('');
      toastTimeoutRef.current = null;
    }, 2200);
  }
  function handleStatusChange(nextStatus: DemoScenario) {
    setDemoPreviewMode(true);
    setStatus(nextStatus);
    setActiveWave('all');
    setResetSignal((value) => value + 1);
    setLocalEvents([]);
    setApprovalPending(false);
    setApprovalConfirmed(false);
  }
  function scrollToPending() {
    pendingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (highlightTimeoutRef.current !== null) window.clearTimeout(highlightTimeoutRef.current);
    setHighlightPending(true);
    highlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightPending(false);
      highlightTimeoutRef.current = null;
    }, 1800);
  }
  function reset() {
    handleStatusChange('matching');
    setLocalEvents([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function exportCsv() {
    downloadText(itemsToCsv(items), `specification-${order.number}.csv`, 'text/csv;charset=utf-8');
  }
  async function copyExecutiveBrief() {
    const brief = buildExecutiveBrief({
      order,
      status,
      statusLabel: currentView.label,
      items,
      totalKopecks,
      matchedCount,
      waves,
    });
    if (!(await copyToClipboard(brief))) {
      announce('Не удалось скопировать сводку');
      return;
    }
    announce('Сводка для руководителя скопирована');
  }
  async function copyOrderNumber() {
    if (!(await copyToClipboard(order.number))) return;
    if (orderCopiedTimeoutRef.current !== null) window.clearTimeout(orderCopiedTimeoutRef.current);
    setOrderCopied(true);
    announce('Скопировано: номер заявки');
    orderCopiedTimeoutRef.current = window.setTimeout(() => {
      setOrderCopied(false);
      orderCopiedTimeoutRef.current = null;
    }, 1800);
  }
  async function approveMatching() {
    if (approvalPending || approvalConfirmed) return;
    if (apiMode !== 'Live REST API + SQLite' || demoPreviewMode) {
      setLocalEvents((events) => [
        ...events,
        {
          id: `demo-approved-${Date.now()}`,
          eventKey: 'approved',
          label: 'Согласование (демо)',
          detail: 'Подбор согласован покупателем (демо-режим)',
        },
      ]);
      setApprovalConfirmed(true);
      announce('Согласование зафиксировано в демо-истории');
      return;
    }
    setApprovalPending(true);
    try {
      const apiEvent = await approveLiveOrder(order.number);
      if (!apiEvent) {
        announce('Согласование не записано: сервер недоступен');
        return;
      }
      setLocalEvents((events) => [
        ...events,
        {
          id: `local-${apiEvent.id}`,
          eventKey: apiEvent.eventKey,
          label: 'Согласование',
          detail: apiEvent.detail,
        },
      ]);
      setApprovalConfirmed(true);
      announce('Согласование записано в историю событий');
    } catch (error) {
      announce(
        `Согласование не записано: ${error instanceof Error ? error.message : 'ошибка сервера'}`,
      );
    } finally {
      setApprovalPending(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">A</span>
          <span>
            <b>AverDoc</b>
            <small>кабинет покупателя</small>
          </span>
        </div>
        <div className="header-meta">
          <span className="secure-label">
            <ShieldCheck size={15} aria-hidden="true" /> Защищённый просмотр
          </span>
          <span className="training-chip">Учебный прототип</span>
        </div>
      </header>
      <main className="page-content">
        <div className="order-intro">
          <div>
            <div className="eyebrow">Входящая заявка · B2B-снабжение</div>
            <div className="order-title-row">
              <h1>
                Заявка <span className="tabular-nums">№{order.number}</span>
              </h1>
              <button
                className={`copy-order ${orderCopied ? 'is-copied' : ''}`}
                type="button"
                onClick={copyOrderNumber}
              >
                <Clipboard size={15} aria-hidden="true" />{' '}
                {orderCopied ? 'Скопировано ✓' : 'Скопировать номер'}
              </button>
            </div>
            <p className="intro-copy">
              Снабжение для наружной канализации · {order.totalCount} позиций
            </p>
          </div>
          <div className="order-status-chip">
            <span className={`status-dot status-dot--${currentView.actionTone}`} />{' '}
            {currentView.shortLabel}
          </div>
        </div>
        <DemoModeBar
          status={status}
          onChange={handleStatusChange}
          onReset={reset}
          onOpenMap={() => setMapOpen(true)}
          apiMode={apiMode}
        />
        <StatusOverview
          order={order}
          status={status}
          onChange={handleStatusChange}
          onApprove={approveMatching}
          approvalConfirmed={approvalConfirmed}
          approvalPending={approvalPending}
        />
        <div className="print-summary">
          <div>
            <b>AverDoc · заявка №{order.number}</b>
            <span>{currentView.label}</span>
          </div>
          <strong className="tabular-nums">
            {status === 'received' ? 'Пока нет суммы' : formatRubles(totalKopecks)}
          </strong>
          <div>
            <span>Плательщик</span>
            <b>{order.payer.name}</b>
            <span>
              ИНН {order.payer.inn} · КПП {order.payer.kpp} · {order.payer.address}
            </span>
          </div>
        </div>
        <div className="workspace-grid">
          <div className="workspace-main">
            <PayerCard
              payer={order.payer}
              onCopied={(label) => announce(`Скопировано: ${label}`)}
            />
            <ShipmentSummary
              waves={waves}
              pendingCount={order.totalCount - matchedCount}
              activeWave={activeWave}
              onSelectWave={setActiveWave}
            />
            <div className={highlightPending ? 'pending-highlight' : ''}>
              <ItemList
                items={items}
                orderNumber={order.number}
                activeWave={activeWave}
                resetSignal={resetSignal}
                onPendingRef={(element) => {
                  pendingRef.current = element;
                }}
                onCopied={(label) => announce(`Скопировано: ${label}`)}
              />
            </div>
            <EventTimeline
              order={order}
              status={status}
              extraEvents={[...serverEvents, ...localEvents]}
            />
          </div>
          <div className="workspace-rail">
            <SummaryPanel
              totalKopecks={totalKopecks}
              matchedCount={matchedCount}
              totalCount={order.totalCount}
              sourceTotalKopecks={order.totalKopecks}
              paidKopecks={paidKopecksForStatus(order, status)}
              invoice={order.invoice}
              status={status}
              paymentStatus={currentView.paymentStatus}
              paymentLabel={paymentLabel}
              invoiceAvailable={currentView.invoiceAvailable}
              onScrollPending={scrollToPending}
              onPreview={() => {
                setPreviewTab('pdf');
                setPreviewOpen(true);
              }}
              onCsv={exportCsv}
              onPrint={() => window.print()}
              onCopyBrief={copyExecutiveBrief}
            />
            <div className="rail-note">
              <strong>Подсказка снабженцу</strong>
              <p>{currentView.railNote}</p>
            </div>
          </div>
        </div>
      </main>
      <footer className="app-footer">
        <span>Учебные реквизиты и документы · AverDoc prototype</span>
        <span>Все суммы в интерфейсе считаются в целых копейках</span>
      </footer>
      <StatusMapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        activeStatus={status}
        order={order}
      />
      <PdfPreviewModal
        open={previewOpen}
        order={order}
        staticOrder={staticOrder}
        items={items}
        currentTotalKopecks={totalKopecks}
        status={status}
        previewTab={previewTab}
        onTabChange={setPreviewTab}
        onClose={() => setPreviewOpen(false)}
        onOpenV2={() => {
          const opened = openInvoiceV2PrintWindow({
            order,
            pdfItems: staticOrder.items.filter((item) => item.status === 'matched'),
            currentItems: items,
            pdfTotalKopecks: staticOrder.totalKopecks,
            variant: status === 'partial_paid' ? 'partial_paid' : 'ready_for_approval',
            originalInvoiceHref: `${import.meta.env.BASE_URL}invoice-demo.pdf`,
          });
          announce(
            opened ? 'Учебный счёт v2 открыт' : 'Разрешите всплывающие окна, чтобы открыть счёт v2',
          );
        }}
      />
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
