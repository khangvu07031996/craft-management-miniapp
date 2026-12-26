import api from './api';

export type DestinationType = 'customer' | 'dealer';

export interface ShipmentStockItem {
  id: string;
  name: string;
  productCode?: string;
  size?: string;
  status: string;
  fulfillmentType?: 'customer' | 'internal';
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  totalQuantity: number;
  quantityMade: number;
  quantityShipped: number;
  quantityRemaining: number;
}

export interface ShipmentLine {
  workItemId: string;
  workItemName: string;
  productCode?: string;
  size?: string;
  quantity: number;
}

export interface Shipment {
  id: string;
  shippedAt: string;
  destinationType: DestinationType;
  recipientName: string;
  recipientPhone?: string;
  note?: string;
  createdByName?: string;
  cancelledAt?: string;
  createdAt?: string;
  items: ShipmentLine[];
}

export interface DealerReceipt {
  id: string;
  receivedAt: string;
  dealerName: string;
  note?: string;
  createdByName?: string;
  cancelledAt?: string;
  createdAt?: string;
  items: ShipmentLine[];
}

export interface DealerBalance {
  dealerKey: string;
  dealerName: string;
  workItemId: string;
  workItemName: string;
  productCode?: string;
  size?: string;
  quantityShipped: number;
  quantityReceived: number;
  quantityOutstanding: number;
}

export interface ShipmentPayload {
  shippedAt: string;
  destinationType: DestinationType;
  recipientName: string;
  recipientPhone?: string;
  dealerId?: string;
  note?: string;
  items: Array<{ workItemId: string; quantity: number }>;
}

export interface DealerReceiptPayload {
  receivedAt: string;
  dealerName: string;
  note?: string;
  items: Array<{ workItemId: string; quantity: number }>;
}

export const shipmentService = {
  stock: async (): Promise<ShipmentStockItem[]> => {
    const response = await api.get('/shipments/stock');
    return response.data.data;
  },
  list: async (): Promise<Shipment[]> => {
    const response = await api.get('/shipments');
    return response.data.data;
  },
  create: async (data: ShipmentPayload): Promise<Shipment> => {
    const response = await api.post('/shipments', data);
    return response.data.data;
  },
  update: async (id: string, data: ShipmentPayload): Promise<Shipment> => {
    const response = await api.put(`/shipments/${id}`, data);
    return response.data.data;
  },
  cancel: async (id: string): Promise<Shipment> => {
    const response = await api.post(`/shipments/${id}/cancel`);
    return response.data.data;
  },
  balances: async (): Promise<DealerBalance[]> => {
    const response = await api.get('/shipments/dealer-balances');
    return response.data.data;
  },
  receipts: async (): Promise<DealerReceipt[]> => {
    const response = await api.get('/shipments/dealer-receipts');
    return response.data.data;
  },
  createReceipt: async (data: DealerReceiptPayload): Promise<DealerReceipt> => {
    const response = await api.post('/shipments/dealer-receipts', data);
    return response.data.data;
  },
  updateReceipt: async (id: string, data: DealerReceiptPayload): Promise<DealerReceipt> => {
    const response = await api.put(`/shipments/dealer-receipts/${id}`, data);
    return response.data.data;
  },
  cancelReceipt: async (id: string): Promise<DealerReceipt> => {
    const response = await api.post(`/shipments/dealer-receipts/${id}/cancel`);
    return response.data.data;
  },
};
