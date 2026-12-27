import { Check, Clipboard, Search, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { OrderItem } from '../domain/types';
import { copyToClipboard } from '../utils/clipboard';
import { formatRubles } from '../utils/format';

type Filter = 'all' | 'matched' | 'pending';

interface ItemListProps {
  items: OrderItem[];
  onPendingRef: (element: HTMLDivElement | null) => void;
}

function ItemRow({ item, onPendingRef }: { item: OrderItem; onPendingRef: (element: HTMLDivElement | null) => void }) {
  const [copied, setCopied] = useState(false);
  const pending = item.status === 'pending';
  async function copySku() {
    if (!item.supplierSku) return;
    const success = await copyToClipboard(item.supplierSku);
    if (!success) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }
  return (
    <div ref={pending ? onPendingRef : undefined} className={`item-row ${pending ? 'item-row--pending' : ''}`} data-item-id={item.id}>
      <div className="item-index"><span>{String(item.id).padStart(2, '0')}</span><i className={pending ? 'dot dot--pending' : 'dot dot--matched'} /></div>
      <div className="item-request"><span className="item-label">Ваш запрос</span><strong>{item.clientName}</strong><span className="item-quantity tabular-nums">{item.quantity} {item.unit}</span></div>
      <div className="item-offer"><span className="item-label">Предложение поставщика</span>{pending ? <strong className="pending-text">Ожидает подбора</strong> : <strong>{item.supplierName}</strong>}{item.supplierSku && <button className="sku-button" type="button" onClick={copySku} title="Скопировать артикул"><Clipboard size={13} aria-hidden="true" /> {item.supplierSku} {copied && <Check size={12} aria-hidden="true" />}</button>}</div>
      <div className="item-price"><span className="item-label">Цена · сумма</span>{pending ? <strong className="pending-text">На оценке</strong> : <><strong className="tabular-nums">{formatRubles(item.unitPriceKopecks ?? 0)}</strong><span className="tabular-nums">{formatRubles(item.lineTotalKopecks ?? 0)}</span></>}</div>
      <div className="item-shipping"><span className="item-label">Отгрузка</span><span className={pending ? 'pending-text' : ''}><Timer size={14} aria-hidden="true" /> {pending ? 'Уточняется после подбора' : item.shippingEta?.replace(' после оплаты', '')}</span></div>
    </div>
  );
}

export function ItemList({ items, onPendingRef }: ItemListProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const visibleItems = useMemo(() => items.filter((item) => {
    if (filter === 'matched' && item.status !== 'matched') return false;
    if (filter === 'pending' && item.status !== 'pending') return false;
    const haystack = `${item.clientName} ${item.supplierName ?? ''} ${item.supplierSku ?? ''}`.toLocaleLowerCase('ru-RU');
    return haystack.includes(query.toLocaleLowerCase('ru-RU'));
  }), [filter, items, query]);
  const counts = { all: items.length, matched: items.filter((item) => item.status === 'matched').length, pending: items.filter((item) => item.status === 'pending').length };

  return (
    <section className="surface-card items-card" aria-labelledby="items-title">
      <div className="section-heading section-heading--items"><div><div className="eyebrow">Спецификация</div><h2 id="items-title">Позиции заявки <span className="count-badge">{items.length}</span></h2></div><div className="search-box"><Search size={16} aria-hidden="true" /><label className="sr-only" htmlFor="item-search">Поиск по названию или артикулу</label><input id="item-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Поиск по названию или артикулу" /></div></div>
      <div className="filter-tabs" role="tablist" aria-label="Фильтр позиций">
        {(['all', 'matched', 'pending'] as Filter[]).map((value) => <button key={value} type="button" role="tab" aria-selected={filter === value} className={filter === value ? 'is-active' : ''} onClick={() => setFilter(value)}>{value === 'all' ? 'Все' : value === 'matched' ? 'Подобраны' : 'Ожидают подбора'} <span>{counts[value]}</span></button>)}
      </div>
      <div className="items-head" aria-hidden="true"><span>№</span><span>Запрос покупателя</span><span>Подбор поставщика</span><span>Стоимость</span><span>Отгрузка</span></div>
      <div className="items-list">{visibleItems.length ? visibleItems.map((item) => <ItemRow key={item.id} item={item} onPendingRef={item.status === 'pending' ? onPendingRef : () => undefined} />) : <p className="empty-list">Ничего не найдено. Попробуй изменить запрос или фильтр.</p>}</div>
    </section>
  );
}
