export type RoleView = 'wholesaler' | 'retailer';

export type WholesalerTab = 'overview' | 'pos' | 'inventory' | 'baki';

export type PaymentMode = 'cash_bkash' | 'partial_baki' | 'full_baki' | 'wallet';

export type CreditTier = 'Platinum Tier' | 'Gold Tier' | 'Silver Tier' | 'Starter Watchlist';

export interface PriceTier {
  minQty: number;
  maxQty: number | null;
  unitPrice: number;
  label: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  banglaName: string;
  packSize: string;
  category: 'Rice & Grains' | 'Edible Oil' | 'Sugar & Salt' | 'Pulses & Spices';
  unitLabel: string;
  stock: number;
  lowStockThreshold: number;
  middlemanPrice: number;
  retailMrp?: number;
  tiers: [PriceTier, PriceTier, PriceTier];
}

export interface Retailer {
  id: string;
  shopName: string;
  ownerName: string;
  location: string;
  phone: string;
  creditScore: number; // 300 - 850
  tier: CreditTier;
  microLoanLimit: number;
  maxBakiLimit: number;
  currentBaki: number;
  walletBalance: number;
  activeLoanAmount: number;
  onTimeRate: number; // percentage
  totalOrdersCount: number;
  totalSavedVsMiddleman: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  unitLabel: string;
  quantity: number;
  unitPrice: number;
  middlemanPrice: number;
  lineTotal: number;
  lineSavings: number;
}

export interface Order {
  id: string;
  chalanNo: string;
  retailerId: string;
  retailerName: string;
  retailerLocation: string;
  items: OrderItem[];
  subtotal: number;
  middlemanBenchmarkTotal: number;
  totalSaved: number;
  paymentMode: PaymentMode;
  paidAmount: number;
  bakiAdded: number;
  status: 'Pending Dispatch' | 'Dispatched';
  source: 'Retailer Portal' | 'Wholesaler POS' | 'AI Chirkut';
  createdAt: string;
}

export interface BakiPaymentRecord {
  id: string;
  retailerId: string;
  retailerName: string;
  amount: number;
  method: 'bKash Merchant' | 'Nagad' | 'Cash' | 'Bank Transfer';
  previousScore: number;
  newScore: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface SeasonalDemandPoint {
  month: string;
  rice: number;
  oil: number;
  sugar: number;
}

export interface SohojPaikariState {
  activeRole: RoleView;
  activeWholesalerTab: WholesalerTab;
  activeRetailerId: string;
  language: 'en' | 'bn';
  communityPoolFilled: number;
  poolJoined: boolean;
  products: Product[];
  retailers: Retailer[];
  orders: Order[];
  bakiPayments: BakiPaymentRecord[];
  wholesalerCart: CartItem[];
  retailerCart: CartItem[];
}
