import { Settings, Sparkles } from 'lucide-react';
import { useSohojPaikari } from '../context/SohojPaikariContext';

interface TopNavProps {
  onOpenAIChirkut: () => void;
  onOpenAISettings: () => void;
}

export function TopNav({ onOpenAIChirkut, onOpenAISettings }: TopNavProps) {
  const {
    state,
    pendingOrdersCount,
    language,
    t,
    toggleLanguage,
    setActiveRole,
  } = useSohojPaikari();

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-black/[0.06] bg-white/70 backdrop-blur-2xl saturate-150 print:hidden">
      <div className="mx-auto flex h-full max-w-[1180px] items-center justify-between gap-3 px-6">
        {/* Left: Minimal Logo + Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1D1D1F] text-white shadow-xs">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M4 10.5L12 4L20 10.5V19C20 19.5523 19.5523 20 19 20H5C4.44772 20 4 19.5523 4 19V10.5Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="14" r="2" fill="#10B981" />
            </svg>
          </div>
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
            {t.brand}
          </span>
        </div>

        {/* Center: Apple Segmented Control Pill */}
        <div
          className="flex items-center rounded-full bg-black/[0.05] p-1"
          role="tablist"
          aria-label="Role switcher"
        >
          <button
            type="button"
            role="tab"
            aria-selected={state.activeRole === 'wholesaler'}
            onClick={() => setActiveRole('wholesaler')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] sm:text-[13px] ${
              state.activeRole === 'wholesaler'
                ? 'bg-white text-[#1D1D1F] shadow-sm'
                : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            <span>{t.wholesaler}</span>
            {pendingOrdersCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#059669] px-1 font-mono-num text-[10px] font-bold text-white">
                {pendingOrdersCount}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.activeRole === 'retailer'}
            onClick={() => setActiveRole('retailer')}
            className={`rounded-full px-4 py-1 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] sm:text-[13px] ${
              state.activeRole === 'retailer'
                ? 'bg-white text-[#1D1D1F] shadow-sm'
                : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            {t.retailer}
          </button>
        </div>

        {/* Right: AI Chirkut Pill + EN|বাং Pill + Settings Gear */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAIChirkut}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#047857] active:scale-[0.97] sm:text-[13px]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.aiChirkut}</span>
          </button>

          <button
            type="button"
            onClick={toggleLanguage}
            title="Switch Language (EN / বাংলা)"
            className="inline-flex h-8 items-center rounded-full bg-black/[0.05] px-2.5 text-[11px] font-semibold transition-all duration-200 hover:bg-black/[0.08] active:scale-[0.97]"
          >
            <span className={language === 'en' ? 'text-[#1D1D1F]' : 'text-[#6E6E73]'}>EN</span>
            <span className="mx-1 text-black/20">|</span>
            <span className={language === 'bn' ? 'text-[#1D1D1F]' : 'text-[#6E6E73]'}>বাং</span>
          </button>

          <button
            type="button"
            onClick={onOpenAISettings}
            title="Demo Settings"
            aria-label="Demo Settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] transition-all duration-200 hover:bg-black/[0.08] hover:text-[#1D1D1F] active:scale-[0.95]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
