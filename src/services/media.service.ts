import api from './api';

export interface MediaAsset {
  id: string;
  workItemId?: string;
  employeeId?: string;
  userId?: string;
  materialIntakeId?: string;
  objectKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  publicUrl: string;
  createdBy?: string;
  createdAt: string;
}

export interface MediaCover {
  workItemId: string;
  publicUrl: string;
  count: number;
}

export interface EmployeeAvatar {
  id: string;
  employeeId: string;
  publicUrl: string;
}

export const mediaService = {
  getCovers: async (): Promise<MediaCover[]> => {
    const response = await api.get('/media/covers');
    return response.data.data;
  },

  listByWorkItem: async (workItemId: string): Promise<MediaAsset[]> => {
    const response = await api.get('/media', { params: { workItemId } });
    return response.data.data;
  },

  upload: async (workItemId: string, files: File[]): Promise<MediaAsset[]> => {
    const form = new FormData();
    form.append('workItemId', workItemId);
    files.forEach((file) => form.append('files', file));
    const response = await api.post('/media', form, {
      headers: { 'Content-Type': undefined },
    });
    return response.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/media/${id}`);
  },

  getEmployeeAvatars: async (): Promise<EmployeeAvatar[]> => {
    const response = await api.get('/media/avatars');
    return response.data.data;
  },

  getEmployeeAvatar: async (employeeId: string): Promise<MediaAsset | null> => {
    const response = await api.get(`/media/employee/${employeeId}`);
    return response.data.data;
  },

  uploadEmployeeAvatar: async (employeeId: string, file: File): Promise<MediaAsset> => {
    const form = new FormData();
    form.append('employeeId', employeeId);
    form.append('file', file);
    const response = await api.post('/media/employee', form, {
      headers: { 'Content-Type': undefined },
    });
    return response.data.data;
  },

  getMyAvatar: async (): Promise<MediaAsset | null> => {
    const response = await api.get('/media/me');
    return response.data.data;
  },

  uploadMyAvatar: async (file: File): Promise<MediaAsset> => {
    const form = new FormData();
    form.append('file', file);
    const response = await api.post('/media/me', form, {
      headers: { 'Content-Type': undefined },
    });
    return response.data.data;
  },

  removeMyAvatar: async (): Promise<void> => {
    await api.delete('/media/me');
  },

  listByMaterialIntake: async (materialIntakeId: string): Promise<MediaAsset[]> => {
    const response = await api.get(`/media/material/${materialIntakeId}`);
    return response.data.data;
  },

  uploadMaterialInvoice: async (materialIntakeId: string, files: File[]): Promise<MediaAsset[]> => {
    const form = new FormData();
    form.append('materialIntakeId', materialIntakeId);
    files.forEach((file) => form.append('files', file));
    const response = await api.post('/media/material', form, {
      headers: { 'Content-Type': undefined },
    });
    return response.data.data;
  },
};
