import { useMemo, useState } from 'react';
import { FileText, Minus, Plus, Trash2 } from 'lucide-react';
import { useSohojPaikari } from '../../context/SohojPaikariContext';
import type { Order, PaymentMode } from '../../types/sohojPaikari';
import { formatBDT, getProductTierInfo } from '../../utils/formatters';
import { ChalanModal } from '../ChalanModal';

export function BulkOrderPOSTab() {
  const {
    state,
    t,
    updateWholesalerCart,
    clearWholesalerCart,
    placeWholesalerPOSOrder,
  } = useSohojPaikari();

  const [selectedRetailerId, setSelectedRetailerId] = useState<string>(
    state.retailers[0]?.id || ''
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash_bkash');
  const [partialPaid, setPartialPaid] = useState<string>('10000');
  const [generatedChalan, setGeneratedChalan] = useState<Order | null>(null);

  const selectedRetailer = useMemo(
    () => state.retailers.find((r) => r.id === selectedRetailerId) || state.retailers[0],
    [state.retailers, selectedRetailerId]
  );

  const cartSummary = useMemo(() => {
    let subtotal = 0;
    let totalSaved = 0;
    for (const item of state.wholesalerCart) {
      const p = state.products.find((prod) => prod.id === item.productId);
      if (!p) continue;
      const { unitPrice, savingsPerUnit } = getProductTierInfo(p, item.quantity);
      subtotal += unitPrice * item.quantity;
      totalSaved += savingsPerUnit * item.quantity;
    }
    return { subtotal, totalSaved };
  }, [state.wholesalerCart, state.products]);

  const handleCheckout = () => {
    if (!selectedRetailer || state.wholesalerCart.length === 0) return;
    const order = placeWholesalerPOSOrder({
      retailerId: selectedRetailer.id,
      paymentMode,
      partialPaidAmount: paymentMode === 'partial_baki' ? Number(partialPaid) || 0 : undefined,
      source: 'Wholesaler POS',
    });
    if (order) {
      setGeneratedChalan(order);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Product Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
        {state.products.map((product) => {
          const cartQty =
            state.wholesalerCart.find((c) => c.productId === product.id)?.quantity || 0;
          const tierInfo = getProductTierInfo(product, Math.max(1, cartQty));
          const nextMin = tierInfo.nextTier?.minQty || product.tiers[2].minQty;
          const progressPct = Math.min(100, Math.round((cartQty / nextMin) * 100));

          return (
            <div
              key={product.id}
              className={`flex flex-col justify-between rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] backdrop-blur-2xl transition-all duration-300 ${
                cartQty > 0 ? 'ring-2 ring-[#059669]/40' : 'ring-1 ring-black/[0.05]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#111827]">{product.name}</h3>
                    <p className="mt-0.5 text-xs text-[#6B7280]">{product.packSize}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-num text-base font-bold text-[#111827]">
                      {formatBDT(tierInfo.unitPrice)}
                    </p>
                    <p className="font-mono-num text-[11px] text-[#6B7280] line-through">
                      {formatBDT(product.middlemanPrice)}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#6B7280]">{tierInfo.activeTier.label}</span>
                    {tierInfo.nextTier && cartQty > 0 ? (
                      <span className="font-semibold text-[#059669]">
                        +{tierInfo.unitsToNextTier} for {formatBDT(tierInfo.nextTier.unitPrice)}
                      </span>
                    ) : (
                      <span className="text-[#6B7280]">Stock {product.stock}</span>
                    )}
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#FAFAFA]">
                    <div
                      className="h-full rounded-full bg-[#059669] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between">
                <span className="font-mono-num text-xs font-medium text-[#059669]">
                  Save {formatBDT(tierInfo.savingsPerUnit)}/{product.unitLabel}
                </span>

                {cartQty === 0 ? (
                  <button
                    type="button"
                    onClick={() => updateWholesalerCart(product.id, 1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#059669] hover:text-[#059669]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateWholesalerCart(product.id, cartQty - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#EAEAEA] text-[#111827] hover:bg-[#FAFAFA]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={product.stock}
                      value={cartQty}
                      onChange={(e) =>
                        updateWholesalerCart(product.id, parseInt(e.target.value, 10) || 0)
                      }
                      className="w-11 rounded-lg border border-[#EAEAEA] bg-[#FAFAFA] py-1 text-center font-mono-num text-xs font-bold text-[#111827]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateWholesalerCart(product.id, Math.min(product.stock, cartQty + 1))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#059669] text-white hover:bg-[#047857]"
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

      {/* Right Order Builder */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 space-y-5 rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
            <h2 className="text-sm font-semibold text-[#111827]">Order Builder</h2>
            {state.wholesalerCart.length > 0 && (
              <button
                type="button"
                onClick={clearWholesalerCart}
                className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#6B7280]">
              Retailer Shop
            </label>
            <select
              value={selectedRetailer?.id}
              onChange={(e) => setSelectedRetailerId(e.target.value)}
              className="w-full rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] px-3 py-2.5 text-sm font-medium text-[#111827] focus:border-[#059669] focus:outline-none"
            >
              {state.retailers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.shopName} · Score {r.creditScore}
                </option>
              ))}
            </select>
          </div>

          {state.wholesalerCart.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#EAEAEA] bg-[#FAFAFA] py-8 text-center text-xs text-[#6B7280]">
              Select items or use AI Chirkut.
            </div>
          ) : (
            <div className="max-h-52 space-y-2 overflow-y-auto">
              {state.wholesalerCart.map((item) => {
                const p = state.products.find((prod) => prod.id === item.productId);
                if (!p) return null;
                const { unitPrice } = getProductTierInfo(p, item.quantity);
                return (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#111827]">{p.name}</p>
                      <p className="text-[#6B7280]">
                        {item.quantity} {p.unitLabel} × {formatBDT(unitPrice)}
                      </p>
                    </div>
                    <p className="font-mono-num font-bold text-[#111827]">
                      {formatBDT(unitPrice * item.quantity)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#6B7280]">
              Payment Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'cash_bkash', label: 'Cash / bKash' },
                  { id: 'partial_baki', label: 'Partial' },
                  { id: 'full_baki', label: 'Full Baki' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMode(m.id)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    paymentMode === m.id
                      ? 'border-[#059669] bg-emerald-50/50 text-[#059669]'
                      : 'border-[#EAEAEA] bg-white text-[#6B7280]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {paymentMode === 'partial_baki' && (
              <input
                type="number"
                min={0}
                max={cartSummary.subtotal}
                value={partialPaid}
                onChange={(e) => setPartialPaid(e.target.value)}
                placeholder="Paid amount (৳)"
                className="mt-2.5 w-full rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] px-3 py-2 font-mono-num text-sm font-semibold text-[#111827]"
              />
            )}
          </div>

          <div className="space-y-2 border-t border-[#EAEAEA] pt-4">
            <div className="flex justify-between text-xs text-[#6B7280]">
              <span>Bulk Savings</span>
              <span className="font-mono-num font-semibold text-[#059669]">
                +{formatBDT(cartSummary.totalSaved)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#111827]">
              <span>Total</span>
              <span className="font-mono-num">{formatBDT(cartSummary.subtotal)}</span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={state.wholesalerCart.length === 0}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#059669] py-2.5 text-sm font-semibold text-white transition hover:bg-[#047857] active:scale-[0.97] disabled:opacity-45"
            >
              <FileText className="h-4 w-4" />
              <span>{t.confirmChalan}</span>
            </button>
          </div>
        </div>
      </div>

      <ChalanModal order={generatedChalan} onClose={() => setGeneratedChalan(null)} />
    </div>
  );
}
