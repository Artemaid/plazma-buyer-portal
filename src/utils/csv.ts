import type { OrderItem } from '../domain/types';

const headers = [
  '№',
  'Ваш запрос',
  'Предложение поставщика',
  'Артикул',
  'Количество',
  'Единица',
  'Цена за единицу, руб.',
  'Сумма, руб.',
  'Срок отгрузки',
  'Статус',
];

function escapeCsv(value: string | number): string {
  const text = String(value);
  const safeText = /^[=+\-@\t]/.test(text) ? `'${text}` : text;
  return /[";\r\n]/.test(safeText) ? `"${safeText.replaceAll('"', '""')}"` : safeText;
}

function formatCsvRubles(kopecks: number): string {
  return (kopecks / 100).toFixed(2).replace('.', ',');
}

export function itemsToCsv(items: OrderItem[]): string {
  const rows = items.map((item) =>
    [
      item.id,
      item.clientName,
      item.supplierName ?? 'Ожидает подбора',
      item.supplierSku ?? 'На оценке',
      item.quantity,
      item.unit,
      item.unitPriceKopecks === null ? 'На оценке' : formatCsvRubles(item.unitPriceKopecks),
      item.lineTotalKopecks === null ? 'На оценке' : formatCsvRubles(item.lineTotalKopecks),
      item.shippingEta ?? 'Уточняется после подбора',
      item.status === 'matched' ? 'Подобрано' : 'Ожидает подбора',
    ]
      .map(escapeCsv)
      .join(';'),
  );
  return `\uFEFF${[headers.join(';'), ...rows].join('\r\n')}`;
}

export function downloadText(content: string, filename: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
