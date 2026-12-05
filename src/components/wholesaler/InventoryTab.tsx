import { useState } from 'react';
import { Layers, PackagePlus, X } from 'lucide-react';
import { useSohojPaikari } from '../../context/SohojPaikariContext';
import type { Product } from '../../types/sohojPaikari';
import { formatBDT } from '../../utils/formatters';

export function InventoryTab() {
  const { state, restockProduct } = useSohojPaikari();
  const [tierDrawerProduct, setTierDrawerProduct] = useState<Product | null>(null);

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-[24px] bg-white/80 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-black/[0.05] text-[11px] font-medium uppercase tracking-wider text-[#6E6E73]">
              <tr>
                <th className="px-6 py-4">Product</th>
                <th className="px-4 py-4">Stock Health</th>
                <th className="px-4 py-4 text-right">Base Tier</th>
                <th className="px-4 py-4 text-right">Middleman</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {state.products.map((product) => {
                const isLow = product.stock <= product.lowStockThreshold;
                const pct = Math.min(100, Math.round((product.stock / 150) * 100));

                return (
                  <tr key={product.id} className="transition hover:bg-black/[0.02]">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[#1D1D1F]">{product.name}</p>
                      <p className="text-xs text-[#6E6E73]">{product.packSize}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/[0.06]">
                          <div
                            className={`h-full rounded-full ${
                              isLow ? 'bg-[#D97706]' : 'bg-[#059669]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span
                          className={`font-mono-num text-xs font-semibold ${
                            isLow ? 'text-[#D97706]' : 'text-[#1D1D1F]'
                          }`}
                        >
                          {product.stock} {product.unitLabel}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-mono-num font-semibold text-[#1D1D1F]">
                      {formatBDT(product.tiers[0].unitPrice)}
                    </td>
                    <td className="px-4 py-4 text-right font-mono-num text-[#6E6E73] line-through">
                      {formatBDT(product.middlemanPrice)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setTierDrawerProduct(product)}
                          className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] transition hover:bg-black/[0.08] active:scale-[0.97]"
                        >
                          <Layers className="h-3.5 w-3.5 text-[#6E6E73]" />
                          <span>Tiers</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => restockProduct(product.id, 15)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-[0.97]"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                          <span>+15</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right-Side Slide-Over Drawer: Tier Pricing Breakdown */}
      {tierDrawerProduct && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#EAEAEA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
              <div>
                <p className="font-mono-num text-xs text-[#6B7280]">{tierDrawerProduct.sku}</p>
                <h3 className="text-base font-bold text-[#111827]">{tierDrawerProduct.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setTierDrawerProduct(null)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex justify-between rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-4 text-xs">
                <span className="text-[#6B7280]">Middleman Benchmark</span>
                <span className="font-mono-num font-semibold text-[#6B7280] line-through">
                  {formatBDT(tierDrawerProduct.middlemanPrice)}/{tierDrawerProduct.unitLabel}
                </span>
              </div>

              {tierDrawerProduct.tiers.map((tier, idx) => (
                <div
                  key={tier.label}
                  className={`flex items-center justify-between rounded-xl border p-4 ${
                    idx === 2 ? 'border-[#059669] bg-emerald-50/40' : 'border-[#EAEAEA]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{tier.label}</p>
                    <p className="text-xs text-[#059669]">
                      Save {formatBDT(tierDrawerProduct.middlemanPrice - tier.unitPrice)}/
                      {tierDrawerProduct.unitLabel}
                    </p>
                  </div>
                  <p className="font-mono-num text-lg font-bold text-[#111827]">
                    {formatBDT(tier.unitPrice)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
