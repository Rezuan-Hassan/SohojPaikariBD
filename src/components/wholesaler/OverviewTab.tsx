import { useMemo, useState } from 'react';
import { CheckCircle2, FileText, Loader2, Sparkles, X } from 'lucide-react';
import { useSohojPaikari } from '../../context/SohojPaikariContext';
import { SEASONAL_DEMAND_DATA } from '../../data/seedData';
import {
  generateMarketInsightsWithAI,
  type MarketInsightsResponse,
} from '../../config/ai';
import type { Order } from '../../types/sohojPaikari';
import { formatBDT, formatRelativeTime } from '../../utils/formatters';
import { ChalanModal } from '../ChalanModal';

interface OverviewTabProps {
  onOpenAISettings: () => void;
}

export function OverviewTab({ onOpenAISettings }: OverviewTabProps) {
  const { state, t, approveAndDispatchOrder } = useSohojPaikari();

  const [hoveredIdx, setHoveredIdx] = useState<number>(5);
  const [selectedOrderDrawer, setSelectedOrderDrawer] = useState<Order | null>(null);
  const [chalanOrder, setChalanOrder] = useState<Order | null>(null);

  const [insights, setInsights] = useState<MarketInsightsResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const kpis = useMemo(() => {
    const totalVolume = state.orders.reduce((sum, o) => sum + o.subtotal, 0);
    const totalBakiDue = state.retailers.reduce((sum, r) => sum + r.currentBaki, 0);
    const totalSaved = state.retailers.reduce((sum, r) => sum + r.totalSavedVsMiddleman, 0);
    const lowStockCount = state.products.filter((p) => p.stock <= p.lowStockThreshold).length;
    return { totalVolume, totalBakiDue, totalSaved, lowStockCount };
  }, [state.orders, state.retailers, state.products]);

  const pendingOrders = useMemo(
    () => state.orders.filter((o) => o.status === 'Pending Dispatch'),
    [state.orders]
  );

  const recentDispatched = useMemo(
    () => state.orders.filter((o) => o.status === 'Dispatched').slice(0, 3),
    [state.orders]
  );

  const handleGenerateInsights = async () => {
    setIsGenerating(true);
    setAiError(null);
    try {
      const res = await generateMarketInsightsWithAI({
        products: state.products,
        retailers: state.retailers,
      });
      setInsights(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to fetch AI insights.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Minimalist SVG Bar + Area Chart
  const chartW = 520;
  const chartH = 190;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxVal = 700;

  const getX = (idx: number) =>
    padL + (idx / Math.max(1, SEASONAL_DEMAND_DATA.length - 1)) * innerW;
  const getY = (val: number) => padT + innerH - (val / maxVal) * innerH;

  const linePath = SEASONAL_DEMAND_DATA.map(
    (pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(pt.rice)}`
  ).join(' ');

  const areaPath = `${linePath} L ${getX(SEASONAL_DEMAND_DATA.length - 1)} ${
    padT + innerH
  } L ${getX(0)} ${padT + innerH} Z`;

  const activePoint = SEASONAL_DEMAND_DATA[hoveredIdx];

  return (
    <div className="space-y-6">
      {/* 4 Apple Health-Style KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl">
          <p className="text-xs font-medium text-[#6E6E73]">{t.kpiVolume}</p>
          <p className="mt-2 font-mono-num text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F] sm:text-3xl">
            {formatBDT(kpis.totalVolume)}
          </p>
        </div>

        <div className="rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl">
          <p className="text-xs font-medium text-[#6E6E73]">{t.kpiBaki}</p>
          <p className="mt-2 font-mono-num text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F] sm:text-3xl">
            {formatBDT(kpis.totalBakiDue)}
          </p>
        </div>

        <div className="rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl">
          <p className="text-xs font-medium text-[#6E6E73]">{t.kpiSaved}</p>
          <p className="mt-2 font-mono-num text-2xl font-semibold tracking-[-0.025em] text-[#059669] sm:text-3xl">
            {formatBDT(kpis.totalSaved)}
          </p>
        </div>

        <div className="rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl">
          <p className="text-xs font-medium text-[#6E6E73]">{t.kpiLowStock}</p>
          <p className="mt-2 font-mono-num text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F] sm:text-3xl">
            {kpis.lowStockCount}
          </p>
        </div>
      </div>

      {/* Bento Row: Incoming Orders + 6-Month Demand Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Incoming Retailer Orders */}
        <div className="rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-[-0.015em] text-[#1D1D1F]">
              {t.incomingOrders}
            </h2>
            <span className="rounded-full bg-black/[0.04] px-2.5 py-0.5 font-mono-num text-[11px] font-medium text-[#6E6E73]">
              {pendingOrders.length} pending
            </span>
          </div>

          {pendingOrders.length === 0 ? (
            <div className="rounded-2xl bg-black/[0.02] py-8 text-center text-xs text-[#6E6E73]">
              No pending orders.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl bg-black/[0.025] p-4 ring-1 ring-black/[0.04]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOrderDrawer(order)}
                      className="text-left hover:underline"
                    >
                      <p className="text-sm font-semibold text-[#1D1D1F]">{order.retailerName}</p>
                      <p className="text-xs text-[#6E6E73]">
                        {order.items.length} items · {formatRelativeTime(order.createdAt)}
                      </p>
                    </button>
                    <p className="font-mono-num text-sm font-semibold text-[#1D1D1F]">
                      {formatBDT(order.subtotal)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOrderDrawer(order)}
                      className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#6E6E73] ring-1 ring-black/[0.06] transition hover:text-[#1D1D1F] active:scale-[0.97]"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        approveAndDispatchOrder(order.id);
                        setChalanOrder({ ...order, status: 'Dispatched' });
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#047857] active:scale-[0.97]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{t.approveDispatch}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recent Dispatched Chalans */}
          {recentDispatched.length > 0 && (
            <div className="mt-5 border-t border-black/[0.05] pt-4">
              <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-[#6E6E73]">
                Recent Chalans
              </p>
              <div className="space-y-2.5">
                {recentDispatched.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="truncate font-medium text-[#1D1D1F]">
                      {ord.retailerName}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-[#6E6E73]">
                        {formatBDT(ord.subtotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setChalanOrder(ord)}
                        className="inline-flex items-center gap-1 font-semibold text-[#059669] hover:underline"
                      >
                        <FileText className="h-3 w-3" />
                        <span>{t.viewChalan}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Minimal 6-Month Demand SVG Area/Bar Chart */}
        <div className="rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111827]">{t.demandChart}</h2>
            {activePoint && (
              <div className="flex items-center gap-3 font-mono-num text-xs text-[#6B7280]">
                <span className="font-semibold text-[#111827]">{activePoint.month}:</span>
                <span className="text-[#059669]">Rice {activePoint.rice}</span>
                <span>Oil {activePoint.oil}</span>
                <span>Sugar {activePoint.sugar}</span>
              </div>
            )}
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-52 w-full overflow-visible"
            role="img"
            aria-label="6-Month Demand Chart"
          >
            <defs>
              <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#059669" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#059669" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[0, 300, 600].map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="#EAEAEA"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-[#6B7280] font-mono-num text-[10px]"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Subtle Oil Bars */}
            {SEASONAL_DEMAND_DATA.map((pt, i) => {
              const x = getX(i);
              const barH = (pt.oil / maxVal) * innerH;
              return (
                <rect
                  key={`bar-${pt.month}`}
                  x={x - 7}
                  y={padT + innerH - barH}
                  width="14"
                  height={barH}
                  rx="3"
                  fill={hoveredIdx === i ? '#D1FAE5' : '#F3F4F6'}
                />
              );
            })}

            <path d={areaPath} fill="url(#emeraldArea)" />
            <path
              d={linePath}
              fill="none"
              stroke="#059669"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {SEASONAL_DEMAND_DATA.map((pt, i) => {
              const x = getX(i);
              const y = getY(pt.rice);
              const isActive = hoveredIdx === i;
              return (
                <g
                  key={pt.month}
                  onMouseEnter={() => setHoveredIdx(i)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isActive ? 4.5 : 3}
                    fill="#059669"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y={chartH - 6}
                    textAnchor="middle"
                    className={`text-[11px] font-medium ${
                      isActive ? 'fill-[#111827] font-semibold' : 'fill-[#6B7280]'
                    }`}
                  >
                    {pt.month}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Compact AI Advisor (3 Crisp 1-Line Bullets) */}
      <div className="rounded-[24px] bg-white/80 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] backdrop-blur-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#059669]" />
            <h2 className="text-sm font-semibold tracking-[-0.015em] text-[#1D1D1F]">
              {t.aiAdvisor}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => void handleGenerateInsights()}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-4 py-1.5 text-xs font-semibold text-[#1D1D1F] transition hover:bg-[#059669]/10 hover:text-[#059669] active:scale-[0.97] disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              <span>{t.generateInsights}</span>
            )}
          </button>
        </div>

        {aiError && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            <span>{aiError}</span>
            {aiError.toLowerCase().includes('api key') && (
              <button
                type="button"
                onClick={onOpenAISettings}
                className="font-semibold underline"
              >
                Set API Key
              </button>
            )}
          </div>
        )}

        {insights ? (
          <ul className="mt-4 space-y-2">
            {insights.insights.slice(0, 3).map((ins, i) => (
              <li
                key={i}
                className="flex items-baseline gap-2.5 text-xs text-[#111827]"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]" />
                <span>
                  <strong className="font-semibold">{ins.title}:</strong>{' '}
                  <span className="text-[#6B7280]">{ins.action}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-[#6B7280]">
            Run Gemini 3.5 Flash for 3 concise restock and baki liquidity insights.
          </p>
        )}
      </div>

      {/* Right-Side Slide-Over Drawer: Order Details */}
      {selectedOrderDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#EAEAEA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
              <div>
                <p className="font-mono-num text-xs font-semibold text-[#059669]">
                  {selectedOrderDrawer.chalanNo}
                </p>
                <h3 className="text-base font-bold text-[#111827]">
                  {selectedOrderDrawer.retailerName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderDrawer(null)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
              {selectedOrderDrawer.items.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#111827]">{item.productName}</p>
                    <p className="text-[#6B7280]">
                      {item.quantity} {item.unitLabel} × {formatBDT(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-mono-num font-bold text-[#111827]">
                    {formatBDT(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-t border-[#EAEAEA] pt-4">
              <div className="mb-3 flex justify-between text-sm font-bold text-[#111827]">
                <span>Total</span>
                <span className="font-mono-num">{formatBDT(selectedOrderDrawer.subtotal)}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setChalanOrder(selectedOrderDrawer);
                    setSelectedOrderDrawer(null);
                  }}
                  className="flex-1 rounded-xl border border-[#EAEAEA] py-2.5 text-xs font-semibold text-[#111827]"
                >
                  View Chalan
                </button>
                {selectedOrderDrawer.status === 'Pending Dispatch' && (
                  <button
                    type="button"
                    onClick={() => {
                      approveAndDispatchOrder(selectedOrderDrawer.id);
                      setChalanOrder({ ...selectedOrderDrawer, status: 'Dispatched' });
                      setSelectedOrderDrawer(null);
                    }}
                    className="flex-1 rounded-xl bg-[#059669] py-2.5 text-xs font-semibold text-white"
                  >
                    Approve &amp; Dispatch
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Digital Wholesale Chalan Modal */}
      <ChalanModal order={chalanOrder} onClose={() => setChalanOrder(null)} />
    </div>
  );
}
