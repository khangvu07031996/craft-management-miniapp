import api from './api';

export interface SteelCustomer {
  id: string;
  name: string;
  phone?: string;
  note?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SteelCustomerPayload {
  name: string;
  phone?: string;
  note?: string;
  isActive?: boolean;
}

export const steelCustomerService = {
  list: async (activeOnly = false): Promise<SteelCustomer[]> => {
    const response = await api.get('/steel-customers', { params: activeOnly ? { active: '1' } : undefined });
    return response.data.data;
  },
  create: async (data: SteelCustomerPayload): Promise<SteelCustomer> => {
    const response = await api.post('/steel-customers', data);
    return response.data.data;
  },
  update: async (id: string, data: SteelCustomerPayload): Promise<SteelCustomer> => {
    const response = await api.put(`/steel-customers/${id}`, data);
    return response.data.data;
  },
  remove: async (id: string): Promise<void> => {
    await api.delete(`/steel-customers/${id}`);
  },
};
