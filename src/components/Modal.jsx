import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const openModalStack = [];
let savedBodyOverflow = '';

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
}) {
  const modalId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    if (openModalStack.length === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openModalStack.push(modalId);

    function handleKeyDown(e) {
      if (e.key === 'Escape' && openModalStack[openModalStack.length - 1] === modalId) {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCloseRef.current();
      }
    }
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      const idx = openModalStack.lastIndexOf(modalId);
      if (idx !== -1) openModalStack.splice(idx, 1);
      if (openModalStack.length === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, modalId]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/35 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E7E5E0] bg-white shadow-2xl shadow-stone-900/10`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E7E5E0] px-6 py-4">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-[#1C1917]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[#57534E]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1917]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
