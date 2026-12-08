import type { HistoryEntry, OrderItem } from '@/entities/order';

export interface OrderPageProps {
  success?: boolean;
}

export interface OrderKeysProps {
  owner: string;
  id: string;
  items: OrderItem[];
}

export interface OrderCardProps {
  order: HistoryEntry;
}
