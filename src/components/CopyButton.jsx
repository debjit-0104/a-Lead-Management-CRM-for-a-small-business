import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToast } from './toastContext.js';
import { copyText } from '../lib/format.js';

export default function CopyButton({ value, label = 'value', className = '' }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (!value) return null;

  async function handleCopy(e) {
    e.preventDefault();
    e.stopPropagation();
    const ok = await copyText(value);
    if (ok) {
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1600);
      showToast(`Copied ${label}: ${value}`, 'success');
    } else {
      showToast(`Could not copy ${label}.`, 'error');
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${label}`}
      aria-label={`Copy ${label}`}
      className={`inline-flex shrink-0 cursor-copy items-center justify-center rounded p-1 text-[#78716C] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1917] ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[#065F46]" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
