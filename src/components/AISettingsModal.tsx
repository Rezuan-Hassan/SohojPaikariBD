import { RotateCcw, Settings, X } from 'lucide-react';
import { useSohojPaikari } from '../context/SohojPaikariContext';

interface AISettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AISettingsModal({ isOpen, onClose }: AISettingsModalProps) {
  const { resetDemo } = useSohojPaikari();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-md">
      <div className="animate-apple-enter w-full max-w-sm rounded-[28px] bg-white/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.14)] ring-1 ring-black/[0.06] backdrop-blur-2xl">
        <div className="flex items-center justify-between border-b border-black/[0.05] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-black/[0.05] text-[#1D1D1F]">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#1D1D1F]">Demo Settings</h2>
              <p className="text-[11px] text-[#6E6E73]">AETHERMIND 2026 · Round 1 UI</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-black/[0.05] p-1.5 text-[#6E6E73] transition hover:bg-black/[0.08] hover:text-[#1D1D1F] active:scale-[0.95]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-2xl bg-black/[0.03] p-4 text-xs leading-relaxed text-[#6E6E73] ring-1 ring-black/[0.04]">
            All wholesale orders, baki repayments, and micro-loan simulations are persisted locally
            in browser storage for demonstration.
          </div>

          <button
            type="button"
            onClick={() => {
              resetDemo();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] py-2.5 text-xs font-semibold text-white transition hover:bg-black active:scale-[0.97]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
