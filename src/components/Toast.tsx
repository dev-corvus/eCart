import { CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-36 md:bottom-22 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50"
    >
      <div className="rounded-2xl bg-[#364143] border border-[#b0c4b1]/40 shadow-xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <CheckCircle2 className="w-5 h-5 text-[#b0c4b1] shrink-0" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#f7e1d7] truncate">{toast.text}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                onDismiss();
              }}
              className="min-h-[36px] px-3 rounded-xl bg-[#edafb8] text-[#232b2d] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar aviso"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#dedbd2]/70 hover:text-[#f7e1d7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
