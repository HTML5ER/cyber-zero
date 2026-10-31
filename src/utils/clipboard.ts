/**
 * CYBER//ZERO Robust Clipboard Helper for Telegram Mini App (TMA)
 * Handles iOS Safari, Android WebView, and desktop browsers.
 * Provides fallback to hidden <textarea> + document.execCommand('copy')
 * when navigator.clipboard.writeText throws DOMException: NotAllowedError.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  // 1. Try modern async Clipboard API if available and permitted
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.warn(
        '[CYBER//ZERO] navigator.clipboard.writeText failed (common in Telegram Android WebView). Falling back to execCommand:',
        err
      );
    }
  }

  // 2. Fallback to hidden <textarea> + document.execCommand('copy')
  if (typeof document !== 'undefined' && document.body) {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      // Position offscreen without hiding (display: none prevents execCommand from working)
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      textarea.style.fontSize = '12pt'; // Prevent auto-zoom on iOS Safari
      textarea.setAttribute('readonly', '');
      document.body.appendChild(textarea);

      // Select content
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);

      const successful = document.execCommand('copy');
      document.body.removeChild(textarea);

      if (successful) {
        return true;
      }
    } catch (fallbackErr) {
      console.error('[CYBER//ZERO] execCommand copy fallback failed:', fallbackErr);
    }
  }

  return false;
}
