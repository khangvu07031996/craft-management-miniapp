import api from './api';

export type MaterialType = 'steel' | 'gas' | 'chemical' | 'paint' | 'welding_rod';

export interface MaterialIntake {
  id: string;
  materialType: MaterialType;
  materialLabel: string;
  variant?: string;
  quantity: number;
  unit: string;
  unitLabel: string;
  unitPrice: number;
  totalAmount: number;
  supplier: string;
  intakeDate: string;
  note?: string;
  createdBy?: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
  photoCount: number;
  coverUrl?: string;
}

export interface MaterialIntakePayload {
  materialType: MaterialType;
  variant?: string;
  quantity: number;
  unitPrice: number;
  supplier: string;
  intakeDate: string;
  note?: string;
}

export interface MaterialIntakeFilters {
  materialType?: string;
  supplier?: string;
  from?: string;
  to?: string;
}

export const MATERIAL_OPTIONS: Array<{ value: MaterialType; label: string; unitLabel: string }> = [
  { value: 'steel', label: 'Sắt', unitLabel: 'Kg' },
  { value: 'gas', label: 'Khí', unitLabel: 'Bình' },
  { value: 'chemical', label: 'Hóa chất', unitLabel: 'Lít' },
  { value: 'paint', label: 'Sơn', unitLabel: 'Thùng' },
  { value: 'welding_rod', label: 'Que hàn', unitLabel: 'Cuộn' },
];

export const MATERIAL_VARIANTS: Partial<Record<MaterialType, string[]>> = {
  steel: ['Phi 2', 'Phi 3', 'Phi 4', 'Phi 5', 'Phi 6'],
  chemical: ['Axit', 'Kiềm'],
};

export const materialVariantLabel = (materialType: MaterialType) =>
  materialType === 'steel' ? 'Loại sắt' : materialType === 'chemical' ? 'Loại hóa chất' : 'Loại';

export const materialService = {
  list: async (filters: MaterialIntakeFilters = {}): Promise<MaterialIntake[]> => {
    const response = await api.get('/materials', { params: filters });
    return response.data.data;
  },

  getById: async (id: string): Promise<MaterialIntake> => {
    const response = await api.get(`/materials/${id}`);
    return response.data.data;
  },

  create: async (data: MaterialIntakePayload): Promise<MaterialIntake> => {
    const response = await api.post('/materials', data);
    return response.data.data;
  },

  update: async (id: string, data: MaterialIntakePayload): Promise<MaterialIntake> => {
    const response = await api.put(`/materials/${id}`, data);
    return response.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/materials/${id}`);
  },
};
