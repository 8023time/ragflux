import { useState, useCallback } from 'react';

export function useCopy() {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async (text: string, html?: string) => {
    try {
      const rich = html?.trim();
      if (rich && navigator.clipboard.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/plain': new Blob([text], { type: 'text/plain' }),
            'text/html': new Blob([rich], { type: 'text/html' }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(text);
      }
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
      return true;
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return true;
      } catch {
        setCopied(false);
        return false;
      }
    }
  }, []);

  return { copy, copied };
}
