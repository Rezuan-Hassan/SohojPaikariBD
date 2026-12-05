import type { Product, Retailer } from '../types/sohojPaikari';

export interface ParsedChirkutItem {
  productId: string;
  quantity: number;
  unit: string;
  confidence: 'high' | 'medium';
  originalLine: string;
}

export interface ParsedChirkutResponse {
  items: ParsedChirkutItem[];
  banglaConfirmation: string;
}

export interface MarketInsightItem {
  title: string;
  action: string;
  urgency: 'high' | 'medium' | 'opportunity';
}

export interface MarketInsightsResponse {
  headline: string;
  insights: MarketInsightItem[];
}

const SIMULATION_DELAY_MS = 700;

function waitSimulation(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, SIMULATION_DELAY_MS));
}

function normalizeBengaliDigits(input: string): string {
  const map: Record<string, string> = {
    '০': '0',
    '১': '1',
    '২': '2',
    '৩': '3',
    '৪': '4',
    '৫': '5',
    '৬': '6',
    '৭': '7',
    '৮': '8',
    '৯': '9',
  };
  return input.replace(/[০-৯]/g, (d) => map[d] ?? d);
}

const KEYWORD_RULES: Array<{ productId: string; keywords: string[]; defaultQty: number }> = [
  { productId: 'prod-pran-chinigura', keywords: ['চিনিগুঁড়া', 'chinigura', 'pran'], defaultQty: 4 },
  { productId: 'prod-miniket-rice', keywords: ['চাল', 'chal', 'rice', 'miniket', 'মিনিকেট'], defaultQty: 5 },
  { productId: 'prod-rupchanda-oil', keywords: ['তেল', 'tel', 'oil', 'soybean', 'rupchanda', 'রূপচাঁদা'], defaultQty: 3 },
  { productId: 'prod-fresh-sugar', keywords: ['চিনি', 'chini', 'sugar'], defaultQty: 2 },
  { productId: 'prod-teer-atta', keywords: ['আটা', 'atta', 'teer', 'তীর'], defaultQty: 6 },
  { productId: 'prod-aci-salt', keywords: ['লবণ', 'lobon', 'salt', 'aci', 'এসিআই'], defaultQty: 10 },
  { productId: 'prod-masoor-dal', keywords: ['ডাল', 'dal', 'masoor', 'মসুর'], defaultQty: 3 },
  { productId: 'prod-radhuni-spices', keywords: ['মসলা', 'মরিচ', 'হলুদ', 'radhuni', 'chili', 'turmeric'], defaultQty: 4 },
];

export async function parseChirkutOrderWithAI(params: {
  products: Product[];
  textInput?: string;
  imageBase64?: string;
}): Promise<ParsedChirkutResponse> {
  await waitSimulation();

  const normalized = normalizeBengaliDigits(params.textInput || '').toLowerCase();
  const segments = normalized
    .split(/[,;\n]|(?:\s+আর\s+)|(?:\s+ar\s+)|(?:\s+and\s+)/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const matched: ParsedChirkutItem[] = [];
  const seenIds = new Set<string>();

  for (const segment of segments) {
    for (const rule of KEYWORD_RULES) {
      if (seenIds.has(rule.productId)) continue;
      if (rule.keywords.some((kw) => segment.includes(kw))) {
        const product = params.products.find((p) => p.id === rule.productId);
        if (!product) continue;
        const numMatch = segment.match(/(\d+)/);
        const qty = numMatch ? Math.max(1, parseInt(numMatch[1], 10)) : rule.defaultQty;
        seenIds.add(rule.productId);
        matched.push({
          productId: product.id,
          quantity: qty,
          unit: product.unitLabel,
          confidence: 'high',
          originalLine: segment,
        });
        break;
      }
    }
  }

  // Fallback realistic 3-item wholesale order for Chirkut photo or generic input
  if (matched.length === 0) {
    const fallbackSpecs = [
      { id: 'prod-miniket-rice', qty: 5, line: 'Miniket Chal — 5 Bosta' },
      { id: 'prod-rupchanda-oil', qty: 3, line: 'Rupchanda Oil — 3 Carton' },
      { id: 'prod-fresh-sugar', qty: 2, line: 'Fresh Sugar — 2 Bosta' },
    ];
    for (const spec of fallbackSpecs) {
      const product = params.products.find((p) => p.id === spec.id);
      if (product) {
        matched.push({
          productId: product.id,
          quantity: spec.qty,
          unit: product.unitLabel,
          confidence: 'high',
          originalLine: params.imageBase64 ? spec.line : params.textInput || spec.line,
        });
      }
    }
  }

  return {
    items: matched,
    banglaConfirmation: `আপনার ${matched.length}টি পণ্যের পাইকারি অর্ডার প্রস্তুত করা হয়েছে, যাচাই করে কার্টে যোগ করুন।`,
  };
}

export async function generateMarketInsightsWithAI(params: {
  products: Product[];
  retailers: Retailer[];
}): Promise<MarketInsightsResponse> {
  await waitSimulation();

  const lowStock = params.products.filter((p) => p.stock <= p.lowStockThreshold);
  const totalBaki = params.retailers.reduce((sum, r) => sum + r.currentBaki, 0);
  const topBakiRetailer = [...params.retailers].sort((a, b) => b.currentBaki - a.currentBaki)[0];

  const lowStockNames =
    lowStock.length > 0
      ? lowStock.map((p) => `${p.name} (${p.stock} ${p.unitLabel})`).join(', ')
      : 'All SKUs above safety threshold';

  return {
    headline:
      lowStock.length > 0
        ? `Priority restock needed for ${lowStock.length} low-stock SKU${lowStock.length > 1 ? 's' : ''} ahead of Dhaka winter demand.`
        : 'Warehouse stock levels are healthy across all 8 wholesale SKUs.',
    insights: [
      {
        title: 'Urgent Restock Alert',
        action:
          lowStock.length > 0
            ? `Replenish ${lowStockNames} immediately to avoid stockouts on weekend bulk orders.`
            : 'Maintain current 15+ unit safety buffer on Miniket Rice and Rupchanda Oil.',
        urgency: lowStock.length > 0 ? 'high' : 'medium',
      },
      {
        title: 'Dhaka–Savar Demand Trend',
        action:
          'Winter retail velocity for Miniket Rice and Soybean Oil is up 14%; promote Tier-2 bundles to Mirpur-10 & Savar shops.',
        urgency: 'opportunity',
      },
      {
        title: 'Baki Liquidity Recovery',
        action: `Active Bazar Baki stands at ৳${totalBaki.toLocaleString('en-IN')}. Send a polite Bangla reminder to ${
          topBakiRetailer?.shopName || 'active dokandars'
        } to unlock working capital.`,
        urgency: 'medium',
      },
    ],
  };
}

export async function generateBanglaBakiReminderWithAI(retailer: Retailer): Promise<string> {
  await waitSimulation();

  return `আসসালামু আলাইকুম ${retailer.ownerName} ভাই, সহজ পাইকারি বিডি থেকে বলছি। আপনার ${retailer.shopName}-এর বর্তমান বকেয়া ৳${retailer.currentBaki.toLocaleString('en-IN')} বিকাশ বা নগদে পরিশোধ করলে আপনার ক্রেডিট স্কোর (${retailer.creditScore}/850) আরও বাড়বে এবং দ্রুত মাইক্রো-লোন সুবিধা পাবেন। ধন্যবাদ!`;
}
