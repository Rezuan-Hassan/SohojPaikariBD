import { useEffect, useState } from 'react';
import { Landmark, X } from 'lucide-react';
import { useSohojPaikari } from '../../context/SohojPaikariContext';
import { formatBDT } from '../../utils/formatters';

interface MicroLoanModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AMOUNT_PRESETS = [10000, 25000, 50000];
const TENURE_OPTIONS: Array<3 | 6 | 12> = [3, 6, 12];

export function MicroLoanModal({ isOpen, onClose }: MicroLoanModalProps) {
  const { activeRetailer, applyMicroLoan } = useSohojPaikari();

  const availableLoan = Math.max(
    0,
    activeRetailer.microLoanLimit - activeRetailer.activeLoanAmount
  );

  const [loanAmount, setLoanAmount] = useState<number>(() =>
    Math.min(25000, Math.max(5000, availableLoan || 5000))
  );
  const [tenureMonths, setTenureMonths] = useState<3 | 6 | 12>(6);

  useEffect(() => {
    if (isOpen) {
      const defaultAmt =
        availableLoan >= 25000
          ? 25000
          : availableLoan >= 10000
            ? 10000
            : Math.max(5000, availableLoan);
      setLoanAmount(Math.min(defaultAmt, availableLoan));
      setTenureMonths(6);
    }
  }, [isOpen, availableLoan]);

  if (!isOpen) return null;

  const interest = Math.round(loanAmount * 0.09 * (tenureMonths / 12));
  const totalPayable = loanAmount + interest;
  const monthlyEmi = Math.round(totalPayable / tenureMonths);

  const handleDisburse = () => {
    if (loanAmount <= 0 || loanAmount > availableLoan) return;
    const ok = applyMicroLoan(activeRetailer.id, loanAmount);
    if (ok) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-md">
      <div className="animate-apple-enter w-full max-w-md rounded-[28px] bg-white/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.14)] ring-1 ring-black/[0.06] backdrop-blur-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/[0.05] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#059669]/10 text-[#059669]">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                Working-Capital Micro-Loan
              </h2>
              <p className="text-xs text-[#6E6E73]">
                {activeRetailer.shopName} · Score {activeRetailer.creditScore}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-black/[0.05] p-1.5 text-[#6E6E73] transition hover:bg-black/[0.08] hover:text-[#1D1D1F] active:scale-[0.95]"
            aria-label="Close Micro-Loan modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Amount Presets + Slider */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-[#6E6E73]">Select Loan Amount</span>
              <span className="font-mono-num text-lg font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                {formatBDT(loanAmount)}
              </span>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-2">
              {AMOUNT_PRESETS.map((preset) => {
                const disabled = preset > availableLoan;
                const active = loanAmount === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={disabled}
                    onClick={() => setLoanAmount(preset)}
                    className={`rounded-full py-1.5 font-mono-num text-xs font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35 ${
                      active
                        ? 'bg-[#059669] text-white'
                        : 'bg-black/[0.04] text-[#1D1D1F] hover:bg-black/[0.08]'
                    }`}
                  >
                    {formatBDT(preset)}
                  </button>
                );
              })}
            </div>

            <input
              type="range"
              min={Math.min(5000, availableLoan)}
              max={availableLoan}
              step={5000}
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              className="w-full accent-[#059669]"
            />
            <div className="mt-1 flex justify-between font-mono-num text-[11px] text-[#6E6E73]">
              <span>৳5,000</span>
              <span>Limit: {formatBDT(availableLoan)}</span>
            </div>
          </div>

          {/* Tenure Selector */}
          <div>
            <p className="mb-2 text-xs font-medium text-[#6E6E73]">
              Repayment Tenure (9% p.a.)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {TENURE_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTenureMonths(m)}
                  className={`rounded-full py-2 text-xs font-semibold transition active:scale-[0.97] ${
                    tenureMonths === m
                      ? 'bg-[#1D1D1F] text-white'
                      : 'bg-black/[0.04] text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {m} Months
                </button>
              ))}
            </div>
          </div>

          {/* Summary Box */}
          <div className="space-y-2 rounded-2xl bg-black/[0.03] p-4 text-xs ring-1 ring-black/[0.04]">
            <div className="flex justify-between text-[#6E6E73]">
              <span>Principal to Wallet</span>
              <span className="font-mono-num font-semibold text-[#1D1D1F]">
                {formatBDT(loanAmount)}
              </span>
            </div>
            <div className="flex justify-between text-[#6E6E73]">
              <span>Interest (9% p.a.)</span>
              <span className="font-mono-num font-medium text-[#1D1D1F]">
                {formatBDT(interest)}
              </span>
            </div>
            <div className="flex justify-between text-[#6E6E73]">
              <span>Total Payable</span>
              <span className="font-mono-num font-semibold text-[#1D1D1F]">
                {formatBDT(totalPayable)}
              </span>
            </div>
            <div className="flex justify-between border-t border-black/[0.05] pt-2 text-sm font-semibold text-[#059669]">
              <span>Monthly EMI</span>
              <span className="font-mono-num">{formatBDT(monthlyEmi)}/mo</span>
            </div>
          </div>

          {/* Disburse CTA */}
          <button
            type="button"
            disabled={availableLoan <= 0 || loanAmount <= 0}
            onClick={handleDisburse}
            className="w-full rounded-full bg-[#059669] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#047857] active:scale-[0.97] disabled:opacity-40"
          >
            Confirm &amp; Disburse {formatBDT(loanAmount)}
          </button>
        </div>
      </div>
    </div>
  );
}
