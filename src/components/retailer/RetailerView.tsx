import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Monitor,
  Plus,
  RotateCcw,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useSohojPaikari } from '../../context/SohojPaikariContext';
import type { PaymentMode } from '../../types/sohojPaikari';
import { formatBDT, getProductTierInfo, getRetailMrp } from '../../utils/formatters';
import { CreditPassportCard } from './CreditPassportCard';

interface RetailerViewProps {
  onOpenMicroLoan: () => void;
}

export function RetailerView({ onOpenMicroLoan }: RetailerViewProps) {
  const {
    state,
    activeRetailer,
    t,
    setActiveRetailerId,
    updateRetailerCart,
    clearRetailerCart,
    reorderLastBasket,
    placeRetailerOrder,
    joinCommunityPool,
    showToast,
  } = useSohojPaikari();

  const [viewFrame, setViewFrame] = useState<'web' | 'mobile'>('web');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('wallet');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.products;
    return state.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.banglaName.includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [state.products, searchQuery]);

  const isPoolUnlocked = state.poolJoined || state.communityPoolFilled >= 15;

  const cartStats = useMemo(() => {
    let subtotal = 0;
    let totalSaved = 0;
    let totalUnits = 0;
    for (const item of state.retailerCart) {
      const p = state.products.find((prod) => prod.id === item.productId);
      if (!p) continue;
      const tierCalc = getProductTierInfo(p, item.quantity);
      const unitPrice =
        isPoolUnlocked && p.id === 'prod-miniket-rice'
          ? p.tiers[2].unitPrice
          : tierCalc.unitPrice;
      const savingsPerUnit = Math.max(0, p.middlemanPrice - unitPrice);
      subtotal += unitPrice * item.quantity;
      totalSaved += savingsPerUnit * item.quantity;
      totalUnits += item.quantity;
    }
    return { subtotal, totalSaved, totalUnits };
  }, [state.retailerCart, state.products, isPoolUnlocked]);

  const handleReorderLast = () => {
    const ok = reorderLastBasket();
    if (ok) {
      setIsCartOpen(true);
      showToast('Loaded last wholesale basket');
    } else {
      showToast('No previous basket found', 'info');
    }
  };

  const handleCheckout = () => {
    const order = placeRetailerOrder({ paymentMode });
    if (order) {
      setIsCartOpen(false);
    }
  };

  const isMobile = viewFrame === 'mobile';

  const portalContent = (
    <div className="space-y-6">
      <CreditPassportCard compact={isMobile} onOpenMicroLoan={onOpenMicroLoan} />

      {/* Community Bulk Pool ("Ekshathe Kino") */}
      <div className="flex flex-col gap-3 rounded-[22px] bg-white/80 p-5 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#059669]/10 text-[#059669]">
            <Users className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#1D1D1F]">{t.poolTitle}</span>
              <span className="rounded-full bg-[#059669]/10 px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#059669]">
                {state.communityPoolFilled}/15 Bosta
              </span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-1.5 w-36 overflow-hidden rounded-full bg-black/[0.06] sm:w-48">
                <div
                  className="h-full rounded-full bg-[#059669] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: `${Math.min(100, (state.communityPoolFilled / 15) * 100)}%` }}
                />
              </div>
              <span className="text-[11px] text-[#6E6E73]">
                {isPoolUnlocked
                  ? t.poolUnlocked
                  : '3 Bosta left for Tier-3 (৳3,200/bosta)'}
              </span>
            </div>
          </div>
        </div>

        {isPoolUnlocked ? (
          <button
            type="button"
            disabled
            className="inline-flex shrink-0 cursor-default items-center gap-1.5 rounded-full bg-[#059669]/10 px-3.5 py-2 text-xs font-semibold text-[#059669]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Joined · Tier-3 Unlocked</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={joinCommunityPool}
            className="shrink-0 rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-[0.97]"
          >
            {t.poolJoin}
          </button>
        )}
      </div>

      {/* Marketplace Search & Cart Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search rice, oil, sugar, dal..."
            className="w-full rounded-full bg-white/80 py-2.5 pl-10 pr-4 text-sm text-[#1D1D1F] placeholder-[#6E6E73] shadow-2xs ring-1 ring-black/[0.06] backdrop-blur-xl transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/35"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReorderLast}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[#1D1D1F] shadow-2xs ring-1 ring-black/[0.06] transition hover:bg-white active:scale-[0.97]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#059669]" />
            <span>{t.reorderLast}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#047857] active:scale-[0.97]"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span className="font-mono-num">
              {cartStats.totalUnits} · {formatBDT(cartStats.subtotal)}
            </span>
          </button>
        </div>
      </div>

      {/* Apple Store-Style Product Tiles */}
      <div
        className={`grid gap-5 ${
          isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {filteredProducts.map((product) => {
          const cartQty =
            state.retailerCart.find((c) => c.productId === product.id)?.quantity || 0;
          const tierInfo = getProductTierInfo(product, Math.max(1, cartQty));
          const displayUnitPrice =
            isPoolUnlocked && product.id === 'prod-miniket-rice'
              ? product.tiers[2].unitPrice
              : tierInfo.unitPrice;
          const retailMrp = getRetailMrp(product);
          const estProfit = Math.max(0, retailMrp - displayUnitPrice);

          return (
            <div
              key={product.id}
              className={`flex flex-col justify-between rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] backdrop-blur-2xl transition-all duration-300 ${
                cartQty > 0 ? 'ring-2 ring-[#059669]/40' : 'ring-1 ring-black/[0.05]'
              }`}
            >
              <div>
                <h3 className="text-sm font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                  {product.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#6E6E73]">{product.packSize}</p>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-mono-num text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F]">
                    {formatBDT(displayUnitPrice)}
                  </span>
                  <span className="font-mono-num text-xs text-[#6E6E73] line-through">
                    {formatBDT(product.middlemanPrice)}
                  </span>
                </div>

                {/* Retailer Net Profit Estimator Pill */}
                <div className="mt-3 inline-flex items-center rounded-full bg-[#059669]/10 px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#059669]">
                  Est. Shop Profit: +{formatBDT(estProfit)}/{product.unitLabel.toLowerCase()}
                </div>
              </div>

              <div className="mt-5 border-t border-black/[0.05] pt-4">
                {cartQty === 0 ? (
                  <button
                    type="button"
                    onClick={() => updateRetailerCart(product.id, 1)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-full bg-black/[0.04] py-2 text-xs font-semibold text-[#1D1D1F] transition hover:bg-[#059669]/10 hover:text-[#059669] active:scale-[0.97]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.addToCart}</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between rounded-full bg-black/[0.04] p-1">
                    <button
                      type="button"
                      onClick={() => updateRetailerCart(product.id, cartQty - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#1D1D1F] shadow-2xs transition active:scale-[0.92]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono-num text-xs font-semibold text-[#1D1D1F]">
                      {cartQty} {product.unitLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateRetailerCart(product.id, Math.min(product.stock, cartQty + 1))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#059669] text-white shadow-2xs transition hover:bg-[#047857] active:scale-[0.92]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Minimal Shop Selector & Frame Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={activeRetailer.id}
          onChange={(e) => setActiveRetailerId(e.target.value)}
          className="rounded-xl border border-[#EAEAEA] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] focus:border-[#059669] focus:outline-none sm:text-sm"
        >
          {state.retailers.map((r) => (
            <option key={r.id} value={r.id}>
              {r.shopName} · {r.location}
            </option>
          ))}
        </select>

        <div className="flex items-center rounded-xl border border-[#EAEAEA] bg-white p-0.5">
          <button
            type="button"
            onClick={() => setViewFrame('web')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              viewFrame === 'web' ? 'bg-[#111827] text-white' : 'text-[#6B7280]'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Web</span>
          </button>
          <button
            type="button"
            onClick={() => setViewFrame('mobile')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              viewFrame === 'mobile' ? 'bg-[#111827] text-white' : 'text-[#6B7280]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Mobile</span>
          </button>
        </div>
      </div>

      {isMobile ? (
        <div className="flex justify-center py-2">
          <div className="w-full max-w-[400px] overflow-hidden rounded-[2.5rem] border-[8px] border-[#111827] bg-[#FAFAFA]">
            <div className="flex items-center justify-between bg-[#111827] px-6 py-2 text-[10px] font-medium text-white">
              <span>9:41</span>
              <div className="h-3.5 w-20 rounded-full bg-black" />
              <span>4G</span>
            </div>
            <div className="max-h-[72vh] overflow-y-auto p-4">{portalContent}</div>
          </div>
        </div>
      ) : (
        portalContent
      )}

      {/* Right-Side Slide-Over Cart Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#EAEAEA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
              <div>
                <h3 className="text-base font-bold text-[#111827]">Order Basket</h3>
                <p className="text-xs text-[#6B7280]">{activeRetailer.shopName}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto">
              {state.retailerCart.length === 0 ? (
                <p className="py-12 text-center text-xs text-[#6B7280]">Basket is empty.</p>
              ) : (
                state.retailerCart.map((item) => {
                  const p = state.products.find((prod) => prod.id === item.productId);
                  if (!p) return null;
                  const tierCalc = getProductTierInfo(p, item.quantity);
                  const unitPrice =
                    isPoolUnlocked && p.id === 'prod-miniket-rice'
                      ? p.tiers[2].unitPrice
                      : tierCalc.unitPrice;
                  return (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#111827]">{p.name}</p>
                        <p className="text-[#6B7280]">
                          {item.quantity} {p.unitLabel} × {formatBDT(unitPrice)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num font-bold text-[#111827]">
                          {formatBDT(unitPrice * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateRetailerCart(p.id, 0)}
                          className="text-[#6B7280] hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {state.retailerCart.length > 0 && (
              <div className="space-y-4 border-t border-[#EAEAEA] pt-4">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'wallet', label: 'Wallet' },
                      { id: 'cash_bkash', label: 'Cash/bKash' },
                      { id: 'full_baki', label: 'Baki' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMode(m.id)}
                      className={`rounded-xl border py-2 text-xs font-semibold ${
                        paymentMode === m.id
                          ? 'border-[#059669] bg-emerald-50/50 text-[#059669]'
                          : 'border-[#EAEAEA] text-[#6B7280]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-[#059669] font-medium">
                    <span>Middleman Savings</span>
                    <span className="font-mono-num">+{formatBDT(cartStats.totalSaved)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#111827]">
                    <span>Total</span>
                    <span className="font-mono-num">{formatBDT(cartStats.subtotal)}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={clearRetailerCart}
                    className="rounded-xl border border-[#EAEAEA] px-4 py-2.5 text-xs font-semibold text-[#6B7280]"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={handleCheckout}
                    className="flex-1 rounded-xl bg-[#059669] py-2.5 text-xs font-semibold text-white hover:bg-[#047857]"
                  >
                    {t.sendOrder}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
