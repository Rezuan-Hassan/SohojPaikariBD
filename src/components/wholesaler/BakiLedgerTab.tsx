import { useState } from 'react';
import { Check, Copy, Loader2, MessageCircle, MessageSquare, Wallet, X } from 'lucide-react';
import { useSohojPaikari } from '../../context/SohojPaikariContext';
import { generateBanglaBakiReminderWithAI } from '../../config/ai';
import type { BakiPaymentRecord, Retailer } from '../../types/sohojPaikari';
import { formatBDT } from '../../utils/formatters';

interface BakiLedgerTabProps {
  onOpenAISettings: () => void;
}

export function BakiLedgerTab({ onOpenAISettings }: BakiLedgerTabProps) {
  const { state, t, recordBakiPayment, showToast } = useSohojPaikari();

  const [payingRetailer, setPayingRetailer] = useState<Retailer | null>(null);
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<BakiPaymentRecord['method']>('bKash Merchant');

  const [reminderRetailer, setReminderRetailer] = useState<Retailer | null>(null);
  const [reminderText, setReminderText] = useState<string>('');
  const [isGeneratingReminder, setIsGeneratingReminder] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const openPaymentModal = (retailer: Retailer) => {
    setPayingRetailer(retailer);
    setPayAmount(String(retailer.currentBaki));
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingRetailer) return;
    recordBakiPayment({
      retailerId: payingRetailer.id,
      amount: Number(payAmount) || 0,
      method: payMethod,
    });
    setPayingRetailer(null);
  };

  const handleGenerateReminder = async (retailer: Retailer) => {
    setReminderRetailer(retailer);
    setReminderText('');
    setReminderError(null);
    setIsGeneratingReminder(true);
    try {
      const msg = await generateBanglaBakiReminderWithAI(retailer);
      setReminderText(msg);
    } catch (err) {
      setReminderError(err instanceof Error ? err.message : 'Failed to generate reminder.');
    } finally {
      setIsGeneratingReminder(false);
    }
  };

  const handleCopyReminder = () => {
    if (!reminderText) return;
    navigator.clipboard?.writeText(reminderText);
    setCopied(true);
    showToast('Bangla reminder copied');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-[24px] bg-white/80 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-black/[0.05] text-[11px] font-medium uppercase tracking-wider text-[#6E6E73]">
              <tr>
                <th className="px-6 py-4">Shop</th>
                <th className="px-4 py-4">Credit Score</th>
                <th className="px-4 py-4 text-right">Current Baki</th>
                <th className="px-4 py-4 text-right">Micro-Loan Limit</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {state.retailers.map((retailer) => (
                <tr key={retailer.id} className="transition hover:bg-black/[0.02]">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-[#1D1D1F]">{retailer.shopName}</p>
                    <p className="text-xs text-[#6E6E73]">{retailer.location}</p>
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-mono-num font-bold text-[#1D1D1F]">
                      {retailer.creditScore}
                    </span>
                    <span className="ml-1 text-xs text-[#6E6E73]">/850</span>
                  </td>
                  <td className="px-4 py-4 text-right font-mono-num font-bold text-[#1D1D1F]">
                    {formatBDT(retailer.currentBaki)}
                  </td>
                  <td className="px-4 py-4 text-right font-mono-num text-[#6E6E73]">
                    {retailer.microLoanLimit > 0 ? formatBDT(retailer.microLoanLimit) : '—'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={retailer.currentBaki <= 0}
                        onClick={() => openPaymentModal(retailer)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-[0.97] disabled:opacity-35"
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        <span>{t.recordPayment}</span>
                      </button>
                      <button
                        type="button"
                        disabled={retailer.currentBaki <= 0}
                        onClick={() => void handleGenerateReminder(retailer)}
                        className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F] transition hover:bg-black/[0.08] active:scale-[0.97] disabled:opacity-35"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-[#059669]" />
                        <span>{t.aiReminder}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {payingRetailer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#EAEAEA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-3">
              <h3 className="text-sm font-bold text-[#111827]">
                Record Baki · {payingRetailer.shopName}
              </h3>
              <button
                type="button"
                onClick={() => setPayingRetailer(null)}
                className="rounded-lg p-1 text-[#6B7280]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Amount (Due {formatBDT(payingRetailer.currentBaki)})
                </label>
                <input
                  type="number"
                  min={100}
                  max={payingRetailer.currentBaki}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] px-3 py-2 font-mono-num text-sm font-bold text-[#111827]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as BakiPaymentRecord['method'])}
                  className="w-full rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] px-3 py-2 text-sm text-[#111827]"
                >
                  <option value="bKash Merchant">bKash Merchant</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayingRetailer(null)}
                  className="rounded-xl border border-[#EAEAEA] px-4 py-2 text-xs font-medium text-[#6B7280]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Bangla Reminder Modal */}
      {reminderRetailer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#EAEAEA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-3">
              <h3 className="text-sm font-bold text-[#111827]">
                Bangla SMS · {reminderRetailer.shopName}
              </h3>
              <button
                type="button"
                onClick={() => setReminderRetailer(null)}
                className="rounded-lg p-1 text-[#6B7280]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              {isGeneratingReminder ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#6B7280]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#059669]" />
                  <span>Generating Bangla reminder...</span>
                </div>
              ) : reminderError ? (
                <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <p>{reminderError}</p>
                  {reminderError.toLowerCase().includes('api key') && (
                    <button
                      type="button"
                      onClick={() => {
                        setReminderRetailer(null);
                        onOpenAISettings();
                      }}
                      className="font-semibold underline"
                    >
                      Set API Key
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    rows={4}
                    value={reminderText}
                    onChange={(e) => setReminderText(e.target.value)}
                    className="w-full rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-3 text-sm text-[#111827]"
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleCopyReminder}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAEAEA] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#FAFAFA]"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        window.open(
                          `https://wa.me/?text=${encodeURIComponent(reminderText)}`,
                          '_blank',
                          'noopener,noreferrer'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Send on WhatsApp</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
