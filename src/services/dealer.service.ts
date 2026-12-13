import api from './api';

export interface Dealer {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DealerPayload {
  name: string;
  phone?: string;
  address?: string;
  isActive?: boolean;
}

export const dealerService = {
  list: async (activeOnly = false): Promise<Dealer[]> => {
    const response = await api.get('/dealers', { params: activeOnly ? { active: '1' } : undefined });
    return response.data.data;
  },
  create: async (data: DealerPayload): Promise<Dealer> => {
    const response = await api.post('/dealers', data);
    return response.data.data;
  },
  update: async (id: string, data: DealerPayload): Promise<Dealer> => {
    const response = await api.put(`/dealers/${id}`, data);
    return response.data.data;
  },
  remove: async (id: string): Promise<void> => {
    await api.delete(`/dealers/${id}`);
  },
};
