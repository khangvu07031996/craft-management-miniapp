import api from './api';

export const botService = {
  chat: async (message: string): Promise<string> => {
    const response = await api.post('/bots/chat', { message });
    return response.data.data.reply;
  },
};
