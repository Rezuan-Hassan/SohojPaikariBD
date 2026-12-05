import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  Mic,
  MicOff,
  ShoppingCart,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useSohojPaikari } from '../context/SohojPaikariContext';
import { parseChirkutOrderWithAI, type ParsedChirkutItem } from '../config/ai';
import { formatBDT, getProductTierInfo } from '../utils/formatters';

interface AIChirkutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

type InputMode = 'text' | 'photo' | 'voice';

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * Generates a realistic handwritten Bangla/Banglish chirkut PNG on a canvas
 * so judges can test the multimodal Vision pipeline in 1 click.
 */
function createSimulatedChirkutImage(): { base64: string; dataUrl: string } {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm lined notebook paper
    ctx.fillStyle = '#FFFBEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Notebook lines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let y = 70; y < 400; y += 44) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(616, y);
      ctx.stroke();
    }

    // Left margin red line
    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.lineTo(64, 420);
    ctx.stroke();

    // Header
    ctx.fillStyle = '#1E293B';
    ctx.font = 'italic bold 22px Georgia, serif';
    ctx.fillText('Mayer Doa Store — Urgent Chirkut', 82, 52);

    // Handwritten items
    ctx.fillStyle = '#0F172A';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('1. Miniket Chal — 5 Bosta', 88, 108);
    ctx.fillText('2. Rupchanda Soybean Tel (5Lx4) — 4 Carton', 88, 152);
    ctx.fillText('3. Deshi Masoor Dal — 3 Bosta', 88, 196);
    ctx.fillText('4. ACI Lobon — 8 Carton', 88, 240);

    ctx.fillStyle = '#064E3B';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText('Pathay dien bhai, baki khata-y likhen.', 88, 305);
  }
  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.split(',')[1] || '';
  return { base64, dataUrl };
}

export function AIChirkutModal({ isOpen, onClose, onOpenSettings }: AIChirkutModalProps) {
  const { state, pushItemsToActiveCart } = useSohojPaikari();
  const [mode, setMode] = useState<InputMode>('text');
  const [textInput, setTextInput] = useState(
    '৫ বস্তা মিনিকেট চাল, ৩ কার্টন রূপচাঁদা তেল আর ২ বস্তা চিনি পাঠাইয়েন ভাই'
  );
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);

  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'bn-BD' | 'en-US'>('bn-BD');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedItems, setParsedItems] = useState<ParsedChirkutItem[]>([]);
  const [banglaConfirmation, setBanglaConfirmation] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const parsedSummary = useMemo(() => {
    let subtotal = 0;
    let totalSavings = 0;
    for (const item of parsedItems) {
      const product = state.products.find((p) => p.id === item.productId);
      if (!product || item.quantity <= 0) continue;
      const { unitPrice, savingsPerUnit } = getProductTierInfo(product, item.quantity);
      subtotal += unitPrice * item.quantity;
      totalSavings += savingsPerUnit * item.quantity;
    }
    return { subtotal, totalSavings };
  }, [parsedItems, state.products]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] || '';
      setImagePreview(result);
      setImageBase64(base64);
      setMode('photo');
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceRecording = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setError(
        'Web Speech API is not supported in this browser. Try Chrome/Edge or use Text / Photo mode.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = voiceLang;
      rec.interimResults = true;
      rec.continuous = false;

      rec.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((res) => res[0]?.transcript || '')
          .join(' ')
          .trim();
        if (transcript) {
          setTextInput(transcript);
        }
      };

      rec.onerror = (ev) => {
        setIsListening(false);
        if (ev.error !== 'no-speech') {
          setError(`Voice capture error (${ev.error}). You can type or pick a preset below.`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      setError(null);
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setError('Could not start microphone. Please allow mic permissions.');
    }
  };

  const runExtraction = async (override?: {
    text?: string;
    imgBase64?: string;
    imgMime?: string;
  }) => {
    const effectiveText = override?.text ?? textInput;
    const effectiveImg = override?.imgBase64 ?? (mode === 'photo' ? imageBase64 : undefined);

    if (!effectiveText.trim() && !effectiveImg) {
      setError('Please enter a Bangla/Banglish order or upload a chirkut photo.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const result = await parseChirkutOrderWithAI({
        products: state.products,
        textInput: effectiveText.trim() || undefined,
        imageBase64: effectiveImg,
      });
      setParsedItems(result.items);
      setBanglaConfirmation(result.banglaConfirmation);
      if (result.items.length === 0) {
        setError('No matching wholesale SKUs were detected. Try another preset or clearer text.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse order.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreset1 = () => {
    const preset = '৫ বস্তা মিনিকেট চাল, ৩ কার্টন রূপচাঁদা তেল আর ২ বস্তা চিনি পাঠাইয়েন ভাই';
    setMode('text');
    setTextInput(preset);
    setParsedItems([]);
    setBanglaConfirmation(null);
    void runExtraction({ text: preset, imgBase64: undefined });
  };

  const handlePreset2 = () => {
    const preset = '10 carton aci lobon ar 6 carton teer atta lagbe';
    setMode('text');
    setTextInput(preset);
    setParsedItems([]);
    setBanglaConfirmation(null);
    void runExtraction({ text: preset, imgBase64: undefined });
  };

  const handlePreset3Handwritten = () => {
    const { base64, dataUrl } = createSimulatedChirkutImage();
    setMode('photo');
    setImagePreview(dataUrl);
    setImageBase64(base64);
    setTextInput('');
    setParsedItems([]);
    setBanglaConfirmation(null);
    void runExtraction({ text: '', imgBase64: base64, imgMime: 'image/png' });
  };

  const updateParsedQty = (index: number, qty: number) => {
    setParsedItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, quantity: Math.max(1, qty) } : item))
    );
  };

  const removeParsedItem = (index: number) => {
    setParsedItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleConfirmPush = () => {
    const valid = parsedItems
      .filter((i) => i.quantity > 0)
      .map((i) => ({ productId: i.productId, quantity: i.quantity }));
    if (valid.length === 0) return;
    pushItemsToActiveCart(valid);
    onClose();
  };

  const isGlowing = isListening || isLoading;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-3 backdrop-blur-md sm:p-5">
      <div
        className={`animate-apple-enter flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] bg-white/95 backdrop-blur-2xl transition-all duration-500 ${
          isGlowing
            ? 'ring-2 ring-[#10B981]/50 shadow-[0_0_60px_rgba(16,185,129,0.22),0_24px_80px_rgba(0,0,0,0.14)]'
            : 'ring-1 ring-black/[0.06] shadow-[0_24px_80px_rgba(0,0,0,0.14)]'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/[0.05] px-7 py-5">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-2xl bg-[#059669]/10 text-[#059669] transition ${
                isGlowing ? 'animate-pulse' : ''
              }`}
            >
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                  AI Chirkut &amp; Voice
                </h2>
                <span className="rounded-full bg-[#059669]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#059669]">
                  Round 1 UI Mockup · Simulated AI Flow
                </span>
              </div>
              <p className="text-xs text-[#6E6E73]">
                Photo, Voice, or Bangla Text Order Simulation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-black/[0.05] p-1.5 text-[#6E6E73] transition hover:bg-black/[0.08] hover:text-[#1D1D1F] active:scale-[0.95]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-7">
          {/* 3 Multimodal Apple Segmented Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-full bg-black/[0.05] p-1">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                mode === 'text'
                  ? 'bg-white text-[#1D1D1F] shadow-sm'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Bangla / Text</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('photo')}
              className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                mode === 'photo'
                  ? 'bg-white text-[#1D1D1F] shadow-sm'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Chirkut Photo</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('voice')}
              className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                mode === 'voice'
                  ? 'bg-white text-[#1D1D1F] shadow-sm'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Bangla Voice</span>
            </button>
          </div>

          {/* 1-Click Judge Demo Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-[#6E6E73]">Presets:</span>
            <button
              type="button"
              onClick={handlePreset1}
              disabled={isLoading}
              className="rounded-full bg-black/[0.04] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] transition hover:bg-[#059669]/10 hover:text-[#059669] active:scale-[0.97] disabled:opacity-50"
            >
              ১. বাংলা অর্ডার
            </button>
            <button
              type="button"
              onClick={handlePreset2}
              disabled={isLoading}
              className="rounded-full bg-black/[0.04] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] transition hover:bg-[#059669]/10 hover:text-[#059669] active:scale-[0.97] disabled:opacity-50"
            >
              2. Banglish
            </button>
            <button
              type="button"
              onClick={handlePreset3Handwritten}
              disabled={isLoading}
              className="rounded-full bg-[#059669]/10 px-3 py-1.5 text-xs font-semibold text-[#059669] transition hover:bg-[#059669]/15 active:scale-[0.97] disabled:opacity-50"
            >
              3. Chirkut Photo
            </button>
          </div>

          {/* Input Area based on Mode */}
          {mode === 'text' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Type or paste Bangla / Banglish wholesale order
              </label>
              <textarea
                rows={3}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="উদাহরণ: ৫ বস্তা মিনিকেট চাল, ৩ কার্টন রূপচাঁদা তেল আর ২ বস্তা চিনি..."
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-3.5 text-sm text-[#0F172A] focus:border-[#047857] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
              />
            </div>
          )}

          {mode === 'photo' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              {imagePreview ? (
                <div className="relative overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-3">
                  <img
                    src={imagePreview}
                    alt="Handwritten Chirkut Preview"
                    className="mx-auto max-h-56 rounded-lg object-contain shadow-xs"
                  />
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600">
                      Chirkut image ready for Gemini Vision
                    </span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold text-[#047857] hover:underline"
                    >
                      Change photo
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-[#FAF9F6] py-10 text-slate-600 transition hover:border-[#047857] hover:bg-[#ECFDF5]/40"
                >
                  <Upload className="h-7 w-7 text-[#047857]" />
                  <span className="text-sm font-semibold text-[#0F172A]">
                    Upload Handwritten Chirkut (JPG, PNG, WebP)
                  </span>
                  <span className="text-xs text-slate-500">
                    Or click Preset #3 above to test with a simulated handwritten note
                  </span>
                </button>
              )}
            </div>
          )}

          {mode === 'voice' && (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-6 text-center">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Speech Language:</span>
                <button
                  type="button"
                  onClick={() => setVoiceLang('bn-BD')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    voiceLang === 'bn-BD'
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-white text-slate-600 border border-[#E5E7EB]'
                  }`}
                >
                  বাংলা (bn-BD)
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceLang('en-US')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    voiceLang === 'en-US'
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-white text-slate-600 border border-[#E5E7EB]'
                  }`}
                >
                  English (en-US)
                </button>
              </div>

              <button
                type="button"
                onClick={toggleVoiceRecording}
                className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all ${
                  isListening
                    ? 'bg-red-600 ring-8 ring-red-500/25 animate-pulse'
                    : 'bg-[#064E3B] hover:bg-[#047857]'
                }`}
              >
                {isListening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
              </button>

              {isListening ? (
                <div className="flex items-center gap-1.5">
                  {[14, 24, 18, 28, 16, 22, 12].map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}px`, animationDelay: `${i * 90}ms` }}
                      className="w-1.5 rounded-full bg-[#047857] animate-bounce"
                    />
                  ))}
                  <span className="ml-2 text-xs font-semibold text-[#064E3B]">
                    Listening ({voiceLang})... Speak your order
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Tap mic and say e.g. &quot;পাঁচ বস্তা মিনিকেট চাল আর তিন কার্টন সয়াবিন তেল&quot;
                </p>
              )}

              <textarea
                rows={2}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Voice transcript appears here..."
                className="w-full rounded-xl border border-[#E5E7EB] bg-white p-3 text-sm text-[#0F172A]"
              />
            </div>
          )}

          {/* Action button */}
          <div className="flex items-center justify-end gap-3">
            {isLoading && (
              <div className="animate-apple-shimmer h-2 flex-1 rounded-full" />
            )}
            <button
              type="button"
              onClick={() => void runExtraction()}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-full bg-[#059669] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#047857] active:scale-[0.97] disabled:opacity-60 sm:text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Extracting...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Extract Order</span>
                </>
              )}
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <span>{error}</span>
              {error.toLowerCase().includes('api key') && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
                >
                  Open AI Settings
                </button>
              )}
            </div>
          )}

          {/* Parsed Result Table */}
          {parsedItems.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-[#047857]/25 bg-[#FAF9F6] p-4">
              {banglaConfirmation && (
                <div className="flex items-start gap-2.5 rounded-xl bg-[#ECFDF5] p-3 text-xs font-medium text-[#064E3B]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>{banglaConfirmation}</span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="pb-2">Matched SKU</th>
                      <th className="pb-2">Original Note</th>
                      <th className="pb-2 text-center">Qty</th>
                      <th className="pb-2 text-right">Tier Total</th>
                      <th className="pb-2 text-right">Saved</th>
                      <th className="pb-2 text-right" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {parsedItems.map((item, idx) => {
                      const product = state.products.find((p) => p.id === item.productId);
                      if (!product) return null;
                      const { unitPrice, savingsPerUnit } = getProductTierInfo(
                        product,
                        item.quantity
                      );
                      return (
                        <tr key={`${item.productId}-${idx}`} className="bg-white/60">
                          <td className="py-2.5 pr-2">
                            <div className="font-semibold text-[#0F172A]">{product.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {product.packSize} · {formatBDT(unitPrice)}/{product.unitLabel}
                            </div>
                          </td>
                          <td className="py-2.5 pr-2 text-xs text-slate-500 italic">
                            &quot;{item.originalLine}&quot;
                          </td>
                          <td className="py-2.5 text-center">
                            <input
                              type="number"
                              min={1}
                              value={item.quantity}
                              onChange={(e) =>
                                updateParsedQty(idx, parseInt(e.target.value, 10) || 1)
                              }
                              className="w-16 rounded-lg border border-[#E5E7EB] bg-white px-2 py-1 text-center font-mono-num text-xs font-semibold text-[#0F172A]"
                            />
                          </td>
                          <td className="py-2.5 text-right font-mono-num font-semibold text-[#0F172A]">
                            {formatBDT(unitPrice * item.quantity)}
                          </td>
                          <td className="py-2.5 text-right font-mono-num font-semibold text-[#047857]">
                            +{formatBDT(savingsPerUnit * item.quantity)}
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => removeParsedItem(idx)}
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3">
                <div className="text-xs text-slate-600">
                  Estimated Bulk Total:{' '}
                  <span className="font-mono-num text-sm font-bold text-[#0F172A]">
                    {formatBDT(parsedSummary.subtotal)}
                  </span>{' '}
                  · Middleman Savings:{' '}
                  <span className="font-mono-num text-sm font-bold text-[#047857]">
                    {formatBDT(parsedSummary.totalSavings)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmPush}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#047857] sm:text-sm"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>
                    Confirm &amp; Push to{' '}
                    {state.activeRole === 'wholesaler' ? 'Wholesaler POS' : 'Retailer Cart'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
