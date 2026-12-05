import { Landmark, Wallet } from 'lucide-react';
import { useSohojPaikari } from '../../context/SohojPaikariContext';
import { formatBDT } from '../../utils/formatters';

interface CreditPassportCardProps {
  compact?: boolean;
  onOpenMicroLoan: () => void;
}

export function CreditPassportCard({
  compact = false,
  onOpenMicroLoan,
}: CreditPassportCardProps) {
  const { activeRetailer, t, recordBakiPayment } = useSohojPaikari();

  const availableLoan = Math.max(
    0,
    activeRetailer.microLoanLimit - activeRetailer.activeLoanAmount
  );

  const clampedScore = Math.max(300, Math.min(850, activeRetailer.creditScore));
  const pct = (clampedScore - 300) / (850 - 300);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);

  const handlePayBaki = () => {
    if (activeRetailer.currentBaki <= 0) return;
    recordBakiPayment({
      retailerId: activeRetailer.id,
      amount: Math.min(5000, activeRetailer.currentBaki),
      method: 'bKash Merchant',
    });
  };

  return (
    <div className="rounded-[28px] bg-gradient-to-br from-[#FFFDF9] via-white/90 to-[#ECFDF5]/80 p-7 shadow-[0_12px_40px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.05] ring-inset backdrop-blur-2xl">
      <div
        className={`flex flex-col gap-6 ${
          compact ? '' : 'lg:flex-row lg:items-center lg:justify-between'
        }`}
      >
        {/* Left: Apple Card / Wallet Pass Score & Metrics */}
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="rgba(0,0,0,0.06)"
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#059669"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-num text-xl font-semibold tracking-tight text-[#1D1D1F]">
                {activeRetailer.creditScore}
              </span>
              <span className="text-[10px] font-medium text-[#6E6E73]">/ 850</span>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                {activeRetailer.shopName}
              </h2>
              <span className="rounded-full bg-[#059669]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                {activeRetailer.tier}
              </span>
              {activeRetailer.activeLoanAmount > 0 && (
                <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 font-mono-num text-[11px] font-medium text-[#1D1D1F]">
                  Active Loan: {formatBDT(activeRetailer.activeLoanAmount)}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#6E6E73]">
              {activeRetailer.ownerName} · {activeRetailer.location}
            </p>

            <div className="mt-4 flex flex-wrap items-end gap-6 text-xs">
              <div>
                <p className="text-[#6E6E73]">{t.creditPassportWallet}</p>
                <p className="mt-0.5 font-mono-num text-sm font-semibold text-[#1D1D1F]">
                  {formatBDT(activeRetailer.walletBalance)}
                </p>
              </div>
              <div>
                <p className="text-[#6E6E73]">{t.creditPassportBaki}</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <p className="font-mono-num text-sm font-semibold text-[#1D1D1F]">
                    {formatBDT(activeRetailer.currentBaki)}
                  </p>
                  {activeRetailer.currentBaki > 0 && (
                    <button
                      type="button"
                      onClick={handlePayBaki}
                      className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D1D1F] transition hover:bg-[#059669] hover:text-white active:scale-[0.96]"
                    >
                      <Wallet className="h-3 w-3" />
                      <span>Pay Baki</span>
                    </button>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[#6E6E73]">{t.creditPassportSaved}</p>
                <p className="mt-0.5 font-mono-num text-sm font-semibold text-[#059669]">
                  {formatBDT(activeRetailer.totalSavedVsMiddleman)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Micro-Loan Limit & 1-Click Top-Level Modal Trigger */}
        <div
          className={`flex items-center justify-between gap-4 rounded-2xl bg-white/70 p-4 ring-1 ring-black/[0.05] backdrop-blur-xl ${
            compact ? 'w-full' : 'lg:w-80'
          }`}
        >
          <div>
            <p className="text-[11px] font-medium text-[#6E6E73]">{t.microLoanLimit}</p>
            <p className="mt-0.5 font-mono-num text-lg font-semibold tracking-tight text-[#1D1D1F]">
              {availableLoan > 0 ? formatBDT(availableLoan) : 'Locked'}
            </p>
          </div>

          <button
            type="button"
            disabled={availableLoan <= 0}
            onClick={onOpenMicroLoan}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-[0.97] disabled:opacity-40"
          >
            <Landmark className="h-3.5 w-3.5" />
            <span>{t.requestMicroLoan}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
