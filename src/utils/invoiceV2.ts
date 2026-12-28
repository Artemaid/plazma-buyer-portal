import type { Order, OrderItem } from '../domain/types';
import { formatRubles } from './format';

export type InvoiceV2Variant = 'ready_for_approval' | 'partial_paid';

interface InvoiceV2PrintData {
  order: Order;
  pdfItems: OrderItem[];
  currentItems: OrderItem[];
  pdfTotalKopecks: number;
  variant: InvoiceV2Variant;
  originalInvoiceHref: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function itemRow(item: OrderItem): string {
  const lineTotal = item.lineTotalKopecks ?? 0;
  return `
    <tr>
      <td>${String(item.id).padStart(2, '0')}</td>
      <td>${escapeHtml(item.clientName)}</td>
      <td>${escapeHtml(item.supplierName ?? 'Ожидает подбора')}</td>
      <td>${item.quantity} ${escapeHtml(item.unit)}</td>
      <td class="money">${formatRubles(lineTotal)}</td>
    </tr>`;
}

export function buildInvoiceV2Html({
  order,
  pdfItems,
  currentItems,
  pdfTotalKopecks,
  variant,
  originalInvoiceHref,
}: InvoiceV2PrintData): string {
  const totalKopecks = currentItems.reduce((sum, item) => sum + (item.lineTotalKopecks ?? 0), 0);
  const dueKopecks = Math.max(totalKopecks - pdfTotalKopecks, 0);
  const isSurcharge = variant === 'partial_paid';
  const pdfItemIds = new Set(pdfItems.map((item) => item.id));
  const newItems = currentItems.filter((item) => !pdfItemIds.has(item.id));
  const rows = (isSurcharge ? newItems : currentItems).map(itemRow).join('');
  const title = isSurcharge ? 'Счёт v2 · доплата' : 'Счёт v2 · полный перевыставленный';
  const documentNumber = `DEMO-${order.number}-v2`;
  const summary = isSurcharge
    ? `
      <div class="summary-grid">
        <div><span>Оплаченный счёт v1</span><strong>${formatRubles(pdfTotalKopecks)}</strong></div>
        <div><span>Доплата по счёту v2</span><strong>${formatRubles(dueKopecks)}</strong></div>
      </div>
      <p class="note">Счёт v2 выставлен на ${newItems.length === 1 ? 'новую позицию' : 'новые позиции'} после оплаты. <a href="${escapeHtml(originalInvoiceHref)}" target="_blank" rel="noopener">Оплаченный счёт v1 ${escapeHtml(order.invoice.number)}</a> на ${formatRubles(pdfTotalKopecks)} сохраняется без изменений.</p>`
    : `
      <div class="summary-grid">
        <div><span>Счёт v1</span><strong>${formatRubles(pdfTotalKopecks)}</strong></div>
        <div><span>Новый итог v2</span><strong>${formatRubles(totalKopecks)}</strong></div>
      </div>
      <p class="note">Полный перевыставленный счёт учитывает все 10 позиций текущей спецификации. <a href="${escapeHtml(originalInvoiceHref)}" target="_blank" rel="noopener">Исходный счёт v1 ${escapeHtml(order.invoice.number)}</a> остаётся доступен для сверки.</p>`;

  return `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(documentNumber)} · AverDoc</title>
    <style>
      :root { color: #17212b; font-family: Arial, sans-serif; background: #eef2f4; }
      * { box-sizing: border-box; }
      body { margin: 0; padding: 28px; }
      .sheet { width: min(940px, 100%); margin: 0 auto; padding: 34px; background: #fff; box-shadow: 0 15px 50px rgba(23,33,43,.14); }
      .toolbar { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
      button { border: 0; border-radius: 7px; background: #1d4b68; color: #fff; cursor: pointer; font-weight: 700; padding: 10px 14px; }
      .eyebrow { color: #587080; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
      h1 { margin: 8px 0 4px; font-size: 30px; }
      .subhead { color: #587080; margin: 0; }
      .warning { border: 2px solid #d59a2a; border-radius: 8px; background: #fff1c8; color: #704b08; font-size: 12px; font-weight: 800; letter-spacing: .06em; margin: 24px 0; padding: 12px 14px; text-align: center; }
      .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; border-block: 1px solid #d8e0e5; padding: 15px 0; }
      .meta span, .summary-grid span { display: block; color: #587080; font-size: 11px; }
      .meta strong, .summary-grid strong { display: block; margin-top: 4px; font-size: 14px; }
      .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin: 20px 0 8px; }
      .summary-grid > div { border: 1px solid #d8e0e5; border-radius: 8px; padding: 12px; }
      table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
      th { color: #587080; font-size: 10px; text-align: left; text-transform: uppercase; }
      th, td { border-bottom: 1px solid #d8e0e5; padding: 10px 7px; vertical-align: top; }
      th:first-child, td:first-child { width: 45px; }
      .money { text-align: right; white-space: nowrap; }
      .total { display: flex; justify-content: flex-end; gap: 24px; border-top: 2px solid #17212b; margin-top: 18px; padding-top: 14px; font-size: 18px; font-weight: 800; }
      .note { color: #587080; font-size: 11px; line-height: 1.5; }
      .footer { border-top: 1px solid #d8e0e5; color: #587080; font-size: 10px; margin-top: 28px; padding-top: 12px; }
      @media (max-width: 640px) { body { padding: 0; } .sheet { padding: 20px 15px; } .toolbar { align-items: flex-start; flex-direction: column; } .meta, .summary-grid { grid-template-columns: 1fr; } table { font-size: 11px; } }
      @media print { :root { background: #fff; } body { padding: 0; } .sheet { width: 100%; box-shadow: none; padding: 0; } .toolbar { display: none; } }
    </style>
  </head>
  <body>
    <main class="sheet">
      <div class="toolbar"><span class="eyebrow">AverDoc · учебный контур</span><button type="button" onclick="window.print()">Печать / Сохранить PDF</button></div>
      <div class="eyebrow">${escapeHtml(title)}</div>
      <h1>${escapeHtml(documentNumber)}</h1>
      <p class="subhead">Заявка №${escapeHtml(order.number)} · ООО Учебный покупатель</p>
      <div class="warning">УЧЕБНЫЙ ДОКУМЕНТ · НЕ ДЛЯ ОПЛАТЫ</div>
      <div class="meta">
        <div><span>Покупатель</span><strong>${escapeHtml(order.payer.name)}</strong></div>
        <div><span>ИНН / КПП</span><strong>${escapeHtml(order.payer.inn)} / ${escapeHtml(order.payer.kpp)}</strong></div>
        <div><span>Документ</span><strong>${escapeHtml(documentNumber)}</strong></div>
      </div>
      ${summary}
      <table>
        <thead><tr><th>№</th><th>Запрос покупателя</th><th>Предложение поставщика</th><th>Количество</th><th class="money">Сумма</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="total"><span>Итого</span><span>${formatRubles(isSurcharge ? dueKopecks : totalKopecks)}</span></div>
      <div class="footer">Учебные реквизиты и документ для демонстрации интерфейса. Не использовать для платежей.</div>
    </main>
  </body>
</html>`;
}

export function openInvoiceV2PrintWindow(data: InvoiceV2PrintData): boolean {
  const popup = window.open('', '_blank');
  if (!popup) return false;
  popup.document.open();
  popup.document.write(buildInvoiceV2Html(data));
  popup.document.close();
  popup.opener = null;
  return true;
}
