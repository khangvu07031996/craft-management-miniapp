import { useEffect, useRef, useState } from 'react';
import { ClipboardDocumentCheckIcon, ClipboardDocumentIcon, ShareIcon } from '@heroicons/react/24/outline';
import { canNativeShare, copyText, formatProductShareText, shareText } from '../../utils/productShare';

interface ProductShareButtonsProps {
  name: string;
  productCode?: string | null;
  className?: string;
}

const iconButton =
  'inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-500 dark:hover:bg-gray-700 dark:hover:text-gray-200';

export const ProductShareButtons = ({ name, productCode, className = '' }: ProductShareButtonsProps) => {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number | undefined>(undefined);
  const text = formatProductShareText({ name, productCode });

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const flash = (next: 'copied' | 'failed') => {
    setStatus(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus('idle'), 1800);
  };

  const handleCopy = async (event: React.MouseEvent) => {
    event.stopPropagation();
    flash((await copyText(text)) ? 'copied' : 'failed');
  };

  const handleShare = async (event: React.MouseEvent) => {
    event.stopPropagation();
    await shareText(text);
  };

  const copyLabel = status === 'copied' ? 'Đã chép' : status === 'failed' ? 'Không chép được' : 'Sao chép';

  return (
    <div className={`flex items-center gap-0.5 ${className}`} onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={handleCopy}
        title={copyLabel}
        aria-label={`Sao chép: ${text}`}
        className={`${iconButton} ${status === 'copied' ? '!text-emerald-600' : ''} ${status === 'failed' ? '!text-red-600' : ''}`}
      >
        {status === 'copied' ? <ClipboardDocumentCheckIcon className="h-5 w-5" /> : <ClipboardDocumentIcon className="h-5 w-5" />}
      </button>
      {canNativeShare() && (
        <button type="button" onClick={handleShare} title="Chia sẻ" aria-label={`Chia sẻ: ${text}`} className={iconButton}>
          <ShareIcon className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};
