export interface Receipt {
  id: string;
  orderNumber: string;
  totalMinor: number;
  currency: 'EUR';
  status: 'COMPLETED';
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productName: string;
  productType: string;
  seller: string;
  platform: string;
  region: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  imageUrl?: string | null;
}

export interface OrderPreview {
  id: string;
  productName: string;
  imageUrl: string | null;
}

export interface HistoryEntry extends Receipt {
  totalQuantity?: number;
  lineCount?: number;
  preview?: OrderPreview[];
}

export interface PurchasedKey {
  id: string;
  lineId: string;
  value: string;
}
