import { Check, Clipboard, Search, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ItemSort, OrderItem, ShipmentWaveKey } from '../domain/types';
import { filterItemsByWave, sortItems } from '../domain/calculations';
import { copyToClipboard } from '../utils/clipboard';
import { formatRubles } from '../utils/format';

type Filter = 'all' | 'matched' | 'pending';

const MATCH_LABELS: Record<number, string> = {
  1: 'Бренд Sinikon · ПВХ',
  2: 'ПВХ · наружная канализация',
  3: 'ПВХ · наружная канализация',
  4: 'ПВХ · наружная канализация',
  5: 'ПВХ · наружная канализация',
  6: 'Соединительная ПВХ · наружная канализация',
  7: 'ПВХ · наружная канализация',
  8: 'ПВХ · SN4 · наружная канализация',
  9: 'Канализационный клапан',
};

function matchLabel(item: OrderItem): string {
  return MATCH_LABELS[item.id] ?? 'Уточнено соответствие запроса';
}
interface ItemListProps {
  items: OrderItem[];
  orderNumber: string;
  activeWave: ShipmentWaveKey;
  resetSignal: number;
  onPendingRef: (element: HTMLDivElement | null) => void;
  onCopied: (label: string) => void;
}

function ItemRow({
  item,
  orderNumber,
  onPendingRef,
  onCopied,
}: {
  item: OrderItem;
  orderNumber: string;
  onPendingRef: (element: HTMLDivElement | null) => void;
  onCopied: (label: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [copiedRequest, setCopiedRequest] = useState(false);
  const copiedTimeoutRef = useRef<number | null>(null);
  const copiedRequestTimeoutRef = useRef<number | null>(null);
  const pending = item.status === 'pending';
  useEffect(() => {
    return () => {
      if (copiedTimeoutRef.current !== null) window.clearTimeout(copiedTimeoutRef.current);
      if (copiedRequestTimeoutRef.current !== null)
        window.clearTimeout(copiedRequestTimeoutRef.current);
    };
  }, []);
  async function copySku() {
    if (!item.supplierSku || !(await copyToClipboard(item.supplierSku))) return;
    if (copiedTimeoutRef.current !== null) window.clearTimeout(copiedTimeoutRef.current);
    setCopied(true);
    onCopied(`Артикул ${item.supplierSku}`);
    copiedTimeoutRef.current = window.setTimeout(() => {
      setCopied(false);
      copiedTimeoutRef.current = null;
    }, 1800);
  }
  async function copyManagerRequest() {
    const request = `Заявка №${orderNumber}: подскажите, пожалуйста, ориентировочный срок подбора по позиции №${item.id} «${item.clientName}» (${item.quantity} ${item.unit}).`;
    if (!(await copyToClipboard(request))) return;
    if (copiedRequestTimeoutRef.current !== null)
      window.clearTimeout(copiedRequestTimeoutRef.current);
    setCopiedRequest(true);
    onCopied('Запрос менеджеру');
    copiedRequestTimeoutRef.current = window.setTimeout(() => {
      setCopiedRequest(false);
      copiedRequestTimeoutRef.current = null;
    }, 1800);
  }
  const managerMailto = `mailto:supply@averdoc-demo.example?subject=${encodeURIComponent(`Заявка №${orderNumber}, позиция №${item.id}`)}&body=${encodeURIComponent(`Подскажите, пожалуйста, срок подбора по позиции «${item.clientName}». Контакт учебный.`)}`;
  return (
    <div
      ref={pending ? onPendingRef : undefined}
      className={`item-row ${pending ? 'item-row--pending' : ''}`}
      data-item-id={item.id}
    >
      <div className="item-index">
        <span>{String(item.id).padStart(2, '0')}</span>
        <i className={pending ? 'dot dot--pending' : 'dot dot--matched'} />
      </div>
      <div className="item-request">
        <span className="item-label">Ваш запрос</span>
        <strong>{item.clientName}</strong>
        <span className="item-quantity tabular-nums">
          {item.quantity} {item.unit}
        </span>
      </div>
      <div className="item-offer">
        <span className="match-arrow" aria-hidden="true">
          →
        </span>
        <span className="item-label">Предложение поставщика</span>
        {pending ? (
          <>
            <strong className="pending-text">Ожидает подбора</strong>
            <button type="button" className="manager-copy-button" onClick={copyManagerRequest}>
              <Clipboard size={13} aria-hidden="true" />{' '}
              {copiedRequest ? 'Скопировано ✓' : 'Скопировать запрос менеджеру'}
            </button>
            <a className="manager-contact-button" href={managerMailto}>
              Написать снабженцу
            </a>
            <small className="pending-detail">
              Срок оценки поставщиком в исходной заявке не указан
            </small>
          </>
        ) : (
          <>
            <span className="offer-type">
              {item.supplierName?.includes('демо') ? 'Учебная оценка' : matchLabel(item)}
            </span>
            <strong>{item.supplierName}</strong>
          </>
        )}
        {item.supplierSku && (
          <button
            className="sku-button"
            type="button"
            onClick={copySku}
            title="Скопировать артикул"
          >
            <Clipboard size={13} aria-hidden="true" /> {item.supplierSku}{' '}
            {copied && <Check size={12} aria-hidden="true" />}
          </button>
        )}
      </div>
      <div className="item-price">
        <span className="item-label">Стоимость</span>
        {pending ? (
          <strong className="pending-text">На оценке</strong>
        ) : (
          <>
            <strong className="tabular-nums">{formatRubles(item.lineTotalKopecks ?? 0)}</strong>
            <span className="tabular-nums">
              {item.quantity} {item.unit} × {formatRubles(item.unitPriceKopecks ?? 0)}
            </span>
          </>
        )}
      </div>
      <div className="item-shipping">
        <span className="item-label">Отгрузка</span>
        <span className={pending ? 'pending-text' : ''}>
          <Timer size={14} aria-hidden="true" />{' '}
          {pending ? 'Уточняется после подбора' : item.shippingEta?.replace(' после оплаты', '')}
        </span>
      </div>
    </div>
  );
}

export function ItemList({
  items,
  orderNumber,
  activeWave,
  resetSignal,
  onPendingRef,
  onCopied,
}: ItemListProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<ItemSort>('number');
  useEffect(() => {
    setFilter('all');
    setQuery('');
    setSort('number');
  }, [resetSignal]);
  const counts = {
    all: items.length,
    matched: items.filter((item) => item.status === 'matched').length,
    pending: items.filter((item) => item.status === 'pending').length,
  };
  const visibleItems = useMemo(() => {
    const filtered = filterItemsByWave(items, activeWave).filter((item) => {
      if (filter === 'matched' && item.status !== 'matched') return false;
      if (filter === 'pending' && item.status !== 'pending') return false;
      return `${item.clientName} ${item.supplierName ?? ''} ${item.supplierSku ?? ''}`
        .toLocaleLowerCase('ru-RU')
        .includes(query.toLocaleLowerCase('ru-RU'));
    });
    return sortItems(filtered, sort);
  }, [activeWave, filter, items, query, sort]);
  const filters: Filter[] = ['all', 'matched', 'pending'];
  return (
    <section className="surface-card items-card" aria-labelledby="items-title">
      <div className="section-heading section-heading--items">
        <div>
          <div className="eyebrow">Спецификация</div>
          <h2 id="items-title">
            Позиции заявки <span className="count-badge">{items.length}</span>
          </h2>
        </div>
        <div className="items-tools">
          <div className="search-box">
            <Search size={16} aria-hidden="true" />
            <label className="sr-only" htmlFor="item-search">
              Поиск по названию или артикулу
            </label>
            <input
              id="item-search"
              name="item-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск по названию или артикулу"
            />
          </div>
          <label className="sort-box">
            <span className="sr-only">Сортировка позиций</span>
            <select
              name="item-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as ItemSort)}
            >
              <option value="number">По номеру</option>
              <option value="price_desc">Сначала дорогие</option>
              <option value="shipping">По сроку отгрузки</option>
            </select>
          </label>
        </div>
      </div>
      <div className="filter-tabs" role="tablist" aria-label="Фильтр позиций">
        {filters.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`items-filter-${value}`}
            aria-controls={`items-panel-${value}`}
            aria-selected={filter === value}
            className={filter === value ? 'is-active' : ''}
            onClick={() => setFilter(value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                const nextFilter =
                  filters[
                    (filters.indexOf(value) +
                      (event.key === 'ArrowLeft' ? -1 : 1) +
                      filters.length) %
                      filters.length
                  ];
                setFilter(nextFilter);
                document.getElementById(`items-filter-${nextFilter}`)?.focus();
              }
            }}
          >
            {value === 'all' ? 'Все' : value === 'matched' ? 'Подобраны' : 'Ожидают подбора'}{' '}
            <span>{counts[value]}</span>
          </button>
        ))}
      </div>
      {activeWave !== 'all' && (
        <div className="active-filter">
          Фильтр волны:{' '}
          <b>
            {activeWave === 'pending'
              ? 'Уточняется'
              : activeWave === '2-3'
                ? '2–3 раб. дня'
                : '5–7 раб. дней'}
          </b>
        </div>
      )}
      <div className="items-head" aria-hidden="true">
        <span>№</span>
        <span>Запрос покупателя</span>
        <span>Подбор поставщика</span>
        <span>Стоимость</span>
        <span>Отгрузка</span>
      </div>
      <div
        className="items-list"
        role="tabpanel"
        id={`items-panel-${filter}`}
        aria-labelledby={`items-filter-${filter}`}
        tabIndex={0}
      >
        {visibleItems.length ? (
          visibleItems.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              orderNumber={orderNumber}
              onPendingRef={item.status === 'pending' ? onPendingRef : () => undefined}
              onCopied={onCopied}
            />
          ))
        ) : (
          <p className="empty-list">Ничего не найдено. Попробуйте изменить запрос или фильтр.</p>
        )}
      </div>
    </section>
  );
}
