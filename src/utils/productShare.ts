export interface ProductShareInfo {
  name: string;
  productCode?: string | null;
}

/**
 * "Mã: 261210D Quây cây 2028 Vuông".
 * Tên sản phẩm thường đã chứa sẵn "Mã: <mã> ..." nên giữ nguyên, tránh lặp mã.
 */
export function formatProductShareText({ name, productCode }: ProductShareInfo): string {
  const code = productCode?.trim();
  const title = name.trim();
  if (!code) return title;
  if (title.toLowerCase().includes(code.toLowerCase())) return title;
  return `Mã: ${code} ${title}`;
}

export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to the legacy path
    }
  }

  // Fallback for http/IP access where the async clipboard API is unavailable.
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '0';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

export function canNativeShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/** Returns false when the user dismisses the share sheet or sharing is unavailable. */
export async function shareText(text: string): Promise<boolean> {
  if (!canNativeShare()) return false;
  try {
    await navigator.share({ text });
    return true;
  } catch {
    return false;
  }
}
