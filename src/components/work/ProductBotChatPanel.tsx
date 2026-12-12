import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';
import { botService } from '../../services/bot.service';
import { useAppSelector } from '../../store/hooks';
import { cuaGreeting } from '../../utils/cuaChat';
import { CuaIcon } from './CuaIcon';
import { PaperAirplaneIcon, XMarkIcon } from '@heroicons/react/24/outline';

type ChatRole = 'user' | 'bot';

interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
}

interface ProductBotChatPanelProps {
  onClose: () => void;
  onCreated?: () => void;
}

export const ProductBotChatPanel = ({ onClose, onCreated }: ProductBotChatPanelProps) => {
  const user = useAppSelector((state) => state.auth.user);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'bot', text: cuaGreeting(user?.firstName, user?.lastName) },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isSending]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const isDesktop = window.matchMedia('(min-width: 640px)').matches;
    if (isDesktop) {
      inputRef.current?.focus();
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || isSending) return;

    setError('');
    setInput('');
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, role: 'user', text }]);
    setIsSending(true);

    try {
      const reply = await botService.chat(text);
      setMessages((prev) => [...prev, { id: `bot-${Date.now()}`, role: 'bot', text: reply }]);
      if (reply.startsWith('Cháu đã tạo')) {
        onCreated?.();
      }
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || 'Không gửi được tin nhắn';
      setError(message);
      setMessages((prev) => [...prev, { id: `bot-error-${Date.now()}`, role: 'bot', text: `Lỗi: ${message}` }]);
    } finally {
      setIsSending(false);
      if (window.matchMedia('(min-width: 640px)').matches) {
        inputRef.current?.focus();
      }
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        className="absolute inset-0 hidden bg-black/30 sm:block"
            aria-label="Đóng Cua"
        onClick={onClose}
      />
      <div className="relative z-10 flex h-[100dvh] w-full flex-col bg-white shadow-2xl dark:bg-gray-800 sm:max-w-md">
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] dark:border-gray-700 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <CuaIcon className="h-11 w-11 flex-shrink-0" title="Cua" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-lg">Cua nè</h2>
              <p className="mt-0.5 text-xs leading-snug text-gray-500 dark:text-gray-400">
                Cháu giúp bác tạo sản phẩm bằng 1 tin nhắn.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Đóng"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {error && <ErrorMessage message={error} className="mx-3 mt-3 sm:mx-4" />}

        <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 sm:p-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.role === 'bot' && <CuaIcon className="mb-0.5 h-8 w-8 flex-shrink-0" />}
              <div
                className={`max-w-[92%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm leading-relaxed sm:max-w-[90%] sm:px-4 ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-gray-100'
                }`}
              >
                {message.text}
              </div>
            </div>
          ))}
          {isSending && (
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <CuaIcon className="h-7 w-7 flex-shrink-0" />
              <span>Cua đang trả lời...</span>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 border-t border-gray-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-gray-700"
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Nhắn cho cháu Cua..."
            enterKeyHint="send"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 sm:rounded-lg sm:text-sm"
            disabled={isSending}
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="inline-flex h-11 min-w-11 flex-shrink-0 items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 text-sm font-medium text-white disabled:opacity-50 sm:rounded-lg sm:px-3"
            aria-label="Gửi"
          >
            <PaperAirplaneIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Gửi</span>
          </button>
        </form>
      </div>
    </div>
  );
};
