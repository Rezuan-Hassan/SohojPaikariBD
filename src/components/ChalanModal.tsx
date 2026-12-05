import { MessageCircle, Printer, X } from 'lucide-react';
import type { Order } from '../types/sohojPaikari';
import { formatBDT } from '../utils/formatters';

interface ChalanModalProps {
  order: Order | null;
  onClose: () => void;
}

/**
 * Generates a deterministic minimalist SVG verification QR matrix from a chalan string.
 */
function VerificationQR({ seed }: { seed: string }) {
  const size = 9;
  const cells: boolean[] = [];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      if (isCorner) {
        const isBorder =
          r === 0 ||
          c === 0 ||
          r === 2 ||
          c === 2 ||
          r === size - 1 ||
          c === size - 1 ||
          r === size - 3 ||
          c === size - 3;
        const isCenter =
          (r === 1 && c === 1) ||
          (r === 1 && c === size - 2) ||
          (r === size - 2 && c === 1);
        cells.push(isBorder || isCenter);
      } else {
        hash = Math.imul(hash ^ (r * 31 + c), 16777619);
        cells.push((hash >>> 0) % 2 === 0);
      }
    }
  }

  return (
    <svg
      width="64"
      height="64"
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-md border border-[#EAEAEA] bg-white p-1"
      aria-label="Digital Chalan Verification QR"
    >
      {cells.map((filled, idx) => {
        if (!filled) return null;
        const x = idx % size;
        const y = Math.floor(idx / size);
        return <rect key={idx} x={x} y={y} width="0.92" height="0.92" fill="#111827" />;
      })}
    </svg>
  );
}

export function ChalanModal({ order, onClose }: ChalanModalProps) {
  if (!order) return null;

  const paymentStatus =
    order.bakiAdded === 0
      ? 'Paid'
      : order.paidAmount === 0
        ? 'Baki'
        : 'Partial';

  const statusStyle =
    paymentStatus === 'Paid'
      ? 'bg-emerald-50 text-[#059669] border-emerald-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';

  const shortId = order.chalanNo.replace('SP-CH-', '#SP-');
  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const whatsappSummary = [
    `Sohoj Paikari BD - Digital Chalan (${shortId})`,
    `Shop: ${order.retailerName} (${order.retailerLocation})`,
    `Items: ${order.items.map((i) => `${i.productName} x${i.quantity} ${i.unitLabel}`).join(', ')}`,
    `Total: ${formatBDT(order.subtotal)} | Status: ${paymentStatus}`,
    `Saved vs Middleman: +${formatBDT(order.totalSaved)}`,
  ].join('\n');

  const handleWhatsAppShare = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(whatsappSummary)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-md">
      <div
        id="printable-chalan"
        className="animate-apple-enter w-full max-w-lg rounded-[28px] bg-white/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.14)] ring-1 ring-black/[0.06] backdrop-blur-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-black/[0.05] pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#059669]">
              Sohoj Paikari BD · Chalan
            </p>
            <h2 className="mt-1 font-mono-num text-xl font-semibold tracking-[-0.02em] text-[#1D1D1F]">
              {shortId}
            </h2>
            <p className="mt-0.5 text-xs text-[#6E6E73]">
              {formattedDate} · {order.status}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <VerificationQR seed={order.chalanNo} />
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-black/[0.05] p-1.5 text-[#6E6E73] transition hover:bg-black/[0.08] hover:text-[#1D1D1F] active:scale-[0.95] print:hidden"
              aria-label="Close Chalan"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Shop & Status */}
        <div className="flex items-center justify-between border-b border-[#EAEAEA] py-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
              Billed To
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[#111827]">{order.retailerName}</p>
            <p className="text-xs text-[#6B7280]">{order.retailerLocation}</p>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle}`}
          >
            {paymentStatus}
          </span>
        </div>

        {/* Itemized Bulk Units */}
        <div className="py-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EAEAEA] text-[11px] font-medium text-[#6B7280]">
                <th className="pb-2">Item</th>
                <th className="pb-2 text-right">Qty</th>
                <th className="pb-2 text-right">Rate</th>
                <th className="pb-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA]">
              {order.items.map((item) => (
                <tr key={item.productId}>
                  <td className="py-2.5 pr-2 font-medium text-[#111827]">{item.productName}</td>
                  <td className="py-2.5 text-right font-mono-num text-[#6B7280]">
                    {item.quantity} {item.unitLabel}
                  </td>
                  <td className="py-2.5 text-right font-mono-num text-[#6B7280]">
                    {formatBDT(item.unitPrice)}
                  </td>
                  <td className="py-2.5 text-right font-mono-num font-semibold text-[#111827]">
                    {formatBDT(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="space-y-2 rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-4 text-xs">
          <div className="flex justify-between text-[#6B7280]">
            <span>Tier Discounts Saved</span>
            <span className="font-mono-num font-semibold text-[#059669]">
              +{formatBDT(order.totalSaved)}
            </span>
          </div>
          <div className="flex justify-between text-[#6B7280]">
            <span>Paid Amount</span>
            <span className="font-mono-num font-medium text-[#111827]">
              {formatBDT(order.paidAmount)}
            </span>
          </div>
          {order.bakiAdded > 0 && (
            <div className="flex justify-between text-[#6B7280]">
              <span>Baki Due</span>
              <span className="font-mono-num font-semibold text-amber-700">
                {formatBDT(order.bakiAdded)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#EAEAEA] pt-2 text-sm font-bold text-[#111827]">
            <span>Invoice Total</span>
            <span className="font-mono-num">{formatBDT(order.subtotal)}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2 print:hidden">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-[0.97]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Send on WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-4 py-2 text-xs font-semibold text-[#1D1D1F] transition hover:bg-black/[0.08] active:scale-[0.97]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / Save PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-2 text-xs font-semibold text-[#6E6E73] transition hover:text-[#1D1D1F] active:scale-[0.97]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
