export type ItemStatus = 'matched' | 'pending';
export type PaymentStatus = 'unpaid' | 'paid' | 'partial_paid';
export type ProcessingStatus =
  'received' | 'matching' | 'ready_for_approval' | 'in_delivery' | 'completed';
export type DemoScenario = ProcessingStatus | 'partial_paid';
export type ShipmentWaveKey = 'all' | '2-3' | '5-7' | 'pending';
export type ItemSort = 'number' | 'price_desc' | 'shipping';

export interface Payer {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface Invoice {
  number: string;
  filename: string;
  url: string;
  isTraining: boolean;
  note: string;
}

export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  shippingWave: Exclude<ShipmentWaveKey, 'all' | 'pending'> | null;
  status: ItemStatus;
}

export interface Order {
  number: string;
  processingStatus: ProcessingStatus;
  paymentStatus: PaymentStatus;
  processedCount: number;
  totalCount: number;
  currency: 'RUB';
  totalKopecks: number;
  paidKopecks: number;
  payer: Payer;
  invoice: Invoice;
  items: OrderItem[];
  processingNote: string;
}

export interface StatusView {
  id: DemoScenario;
  processingStatus: ProcessingStatus;
  stepPosition: number;
  label: string;
  shortLabel: string;
  description: string;
  paymentLabel: string;
  paymentStatus: PaymentStatus | 'not_issued';
  actionLabel: string;
  actionTone: 'quiet' | 'primary' | 'success';
  invoiceAvailable: boolean;
  isDemoEstimate: boolean;
  railNote: string;
}

export interface ShipmentWave {
  key: Exclude<ShipmentWaveKey, 'all'>;
  label: string;
  detail: string;
  count: number;
  totalKopecks: number;
}
