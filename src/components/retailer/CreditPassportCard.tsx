import { useState } from 'react';
import { Landmark, X } from 'lucide-react';
import { useSohojPaikari } from '../../context/SohojPaikariContext';
import { formatBDT } from '../../utils/formatters';

interface CreditPassportCardProps {
  compact?: boolean;
}

export function CreditPassportCard({ compact = false }: CreditPassportCardProps) {
  const { activeRetailer, t, applyMicroLoan } = useSohojPaikari();
  const [isLoanDrawerOpen, setIsLoanDrawerOpen] = useState(false);

  const availableLoan = Math.max(
    0,
    activeRetailer.microLoanLimit - activeRetailer.activeLoanAmount
  );
  const [loanAmount, setLoanAmount] = useState<number>(() =>
    Math.min(30000, availableLoan || 30000)
  );
  const [tenureMonths, setTenureMonths] = useState<3 | 6>(3);

  const clampedScore = Math.max(300, Math.min(850, activeRetailer.creditScore));
  const pct = (clampedScore - 300) / (850 - 300);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);

  const openLoanDrawer = () => {
    setLoanAmount(Math.min(30000, Math.max(5000, availableLoan)));
    setIsLoanDrawerOpen(true);
  };

  const handleConfirmLoan = () => {
    const ok = applyMicroLoan(activeRetailer.id, loanAmount);
    if (ok) {
      setIsLoanDrawerOpen(false);
    }
  };

  const interest = Math.round(loanAmount * 0.09 * (tenureMonths / 12));
  const monthlyEmi = Math.round((loanAmount + interest) / tenureMonths);

  return (
    <div className="rounded-[28px] bg-gradient-to-br from-white/95 via-white/85 to-[#ECFDF5]/75 p-7 shadow-[0_12px_40px_rgba(0,0,0,0.05)] ring-1 ring-inset ring-white/60 backdrop-blur-2xl border border-black/[0.05]">
      <div
        className={`flex flex-col gap-6 ${
          compact ? '' : 'lg:flex-row lg:items-center lg:justify-between'
        }`}
      >
        {/* Left: Score Gauge + Shop Metrics */}
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#F3F4F6"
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
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-num text-xl font-bold text-[#111827]">
                {activeRetailer.creditScore}
              </span>
              <span className="text-[10px] font-medium text-[#6B7280]">/ 850</span>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#111827]">{activeRetailer.shopName}</h2>
              <span className="rounded-full border border-[#EAEAEA] bg-[#FAFAFA] px-2.5 py-0.5 text-[11px] font-medium text-[#059669]">
                {activeRetailer.tier}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              {activeRetailer.ownerName} · {activeRetailer.location}
            </p>

            <div className="mt-4 flex flex-wrap gap-6 text-xs">
              <div>
                <p className="text-[#6B7280]">{t.creditPassportWallet}</p>
                <p className="mt-0.5 font-mono-num text-sm font-bold text-[#111827]">
                  {formatBDT(activeRetailer.walletBalance)}
                </p>
              </div>
              <div>
                <p className="text-[#6B7280]">{t.creditPassportBaki}</p>
                <p className="mt-0.5 font-mono-num text-sm font-bold text-[#111827]">
                  {formatBDT(activeRetailer.currentBaki)}
                </p>
              </div>
              <div>
                <p className="text-[#6B7280]">{t.creditPassportSaved}</p>
                <p className="mt-0.5 font-mono-num text-sm font-bold text-[#059669]">
                  {formatBDT(activeRetailer.totalSavedVsMiddleman)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Micro-Loan Limit & 1-Click Drawer Trigger */}
        <div
          className={`flex items-center justify-between gap-4 rounded-2xl bg-white/70 p-4 ring-1 ring-black/[0.05] backdrop-blur-xl ${
            compact ? 'w-full' : 'lg:w-80'
          }`}
        >
          <div>
            <p className="text-[11px] font-medium text-[#6E6E73]">{t.microLoanLimit}</p>
            <p className="mt-0.5 font-mono-num text-lg font-semibold tracking-[-0.02em] text-[#1D1D1F]">
              {availableLoan > 0 ? formatBDT(availableLoan) : 'Locked'}
            </p>
          </div>

          <button
            type="button"
            disabled={availableLoan <= 0}
            onClick={openLoanDrawer}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-[0.97] disabled:opacity-40"
          >
            <Landmark className="h-3.5 w-3.5" />
            <span>{t.requestMicroLoan}</span>
          </button>
        </div>
      </div>

      {/* Right-Side Slide-Over Drawer: Micro-Loan Request */}
      {isLoanDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#EAEAEA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
                  UN SDG 8.3 · SME Credit
                </p>
                <h3 className="text-base font-bold text-[#111827]">Request Micro-Loan</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsLoanDrawerOpen(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex-1 space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#6B7280]">Amount</span>
                  <span className="font-mono-num text-lg font-bold text-[#111827]">
                    {formatBDT(loanAmount)}
                  </span>
                </div>
                <input
                  type="range"
                  min={5000}
                  max={availableLoan}
                  step={5000}
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full accent-[#059669]"
                />
                <div className="mt-1 flex justify-between font-mono-num text-[11px] text-[#6B7280]">
                  <span>৳5,000</span>
                  <span>{formatBDT(availableLoan)}</span>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[#6B7280]">Tenure (9% Annual)</p>
                <div className="grid grid-cols-2 gap-2">
                  {([3, 6] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTenureMonths(m)}
                      className={`rounded-xl border py-2 text-xs font-semibold ${
                        tenureMonths === m
                          ? 'border-[#059669] bg-emerald-50/50 text-[#059669]'
                          : 'border-[#EAEAEA] text-[#6B7280]'
                      }`}
                    >
                      {m} Months
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-4 text-xs">
                <div className="flex justify-between text-[#6B7280]">
                  <span>Wallet Credit</span>
                  <span className="font-mono-num font-semibold text-[#111827]">
                    {formatBDT(loanAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-[#6B7280]">
                  <span>Interest (9% p.a.)</span>
                  <span className="font-mono-num font-medium text-[#111827]">
                    {formatBDT(interest)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#EAEAEA] pt-2 font-bold text-[#059669]">
                  <span>Monthly Installment</span>
                  <span className="font-mono-num">{formatBDT(monthlyEmi)}/mo</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmLoan}
              className="w-full rounded-xl bg-[#059669] py-2.5 text-sm font-semibold text-white hover:bg-[#047857]"
            >
              Credit {formatBDT(loanAmount)} to Wallet
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
