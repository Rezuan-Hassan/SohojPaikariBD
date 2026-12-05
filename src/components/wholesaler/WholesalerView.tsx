import { useSohojPaikari } from '../../context/SohojPaikariContext';
import type { WholesalerTab } from '../../types/sohojPaikari';
import { BakiLedgerTab } from './BakiLedgerTab';
import { BulkOrderPOSTab } from './BulkOrderPOSTab';
import { InventoryTab } from './InventoryTab';
import { OverviewTab } from './OverviewTab';

interface WholesalerViewProps {
  onOpenAISettings: () => void;
}

export function WholesalerView({ onOpenAISettings }: WholesalerViewProps) {
  const { state, pendingOrdersCount, t, setActiveWholesalerTab } = useSohojPaikari();

  const tabs: Array<{ id: WholesalerTab; label: string; badge?: number }> = [
    {
      id: 'overview',
      label: t.tabOverview,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
    },
    {
      id: 'pos',
      label: t.tabPos,
      badge: state.wholesalerCart.length > 0 ? state.wholesalerCart.length : undefined,
    },
    { id: 'inventory', label: t.tabInventory },
    { id: 'baki', label: t.tabBaki },
  ];

  return (
    <div className="space-y-6">
      {/* Sleek Apple Pill Tab Bar */}
      <div className="flex items-center justify-between">
        <nav
          className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] p-1"
          aria-label="Wholesaler sections"
        >
          {tabs.map((tab) => {
            const isActive = state.activeWholesalerTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveWholesalerTab(tab.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] sm:text-[13px] ${
                  isActive
                    ? 'bg-white text-[#1D1D1F] shadow-sm'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="rounded-full bg-[#059669]/10 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#059669]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div key={state.activeWholesalerTab} className="animate-apple-enter">
        {state.activeWholesalerTab === 'overview' && (
          <OverviewTab onOpenAISettings={onOpenAISettings} />
        )}
        {state.activeWholesalerTab === 'pos' && <BulkOrderPOSTab />}
        {state.activeWholesalerTab === 'inventory' && <InventoryTab />}
        {state.activeWholesalerTab === 'baki' && (
          <BakiLedgerTab onOpenAISettings={onOpenAISettings} />
        )}
      </div>
    </div>
  );
}
