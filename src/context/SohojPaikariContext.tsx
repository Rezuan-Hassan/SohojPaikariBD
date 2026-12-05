import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ToastItem } from '../components/Toast';
import { UI_TEXT, type AppLanguage } from '../config/i18n';
import { getInitialDemoState } from '../data/seedData';
import type {
  BakiPaymentRecord,
  CartItem,
  Order,
  OrderItem,
  PaymentMode,
  Retailer,
  RoleView,
  SohojPaikariState,
  WholesalerTab,
} from '../types/sohojPaikari';
import { formatBDT, getCreditTierFromScore, getProductTierInfo } from '../utils/formatters';

const STORAGE_KEY = 'sohoj_paikari_bd_v2';

function loadInitialState(): SohojPaikariState {
  const defaults = getInitialDemoState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SohojPaikariState>;
      const isValidSchema =
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray(parsed.products) &&
        parsed.products.length > 0 &&
        Array.isArray(parsed.retailers) &&
        parsed.retailers.length > 0 &&
        Array.isArray(parsed.orders) &&
        Array.isArray(parsed.bakiPayments) &&
        Array.isArray(parsed.wholesalerCart) &&
        Array.isArray(parsed.retailerCart);

      if (isValidSchema) {
        const poolFilled =
          typeof parsed.communityPoolFilled === 'number' ? parsed.communityPoolFilled : 12;
        return {
          ...defaults,
          ...parsed,
          activeRole: parsed.activeRole === 'retailer' ? 'retailer' : 'wholesaler',
          language: parsed.language === 'bn' ? 'bn' : 'en',
          communityPoolFilled: poolFilled,
          poolJoined:
            typeof parsed.poolJoined === 'boolean' ? parsed.poolJoined : poolFilled >= 15,
        };
      }
    }
  } catch {
    // Fallback to fresh deep copy
  }
  return defaults;
}

interface SohojPaikariContextValue {
  state: SohojPaikariState;
  activeRetailer: Retailer;
  pendingOrdersCount: number;
  language: AppLanguage;
  t: (typeof UI_TEXT)[AppLanguage];
  toggleLanguage: () => void;
  joinCommunityPool: () => void;
  toasts: ToastItem[];
  showToast: (message: string, tone?: 'success' | 'info') => void;
  dismissToast: (id: string) => void;
  setActiveRole: (role: RoleView) => void;
  setActiveWholesalerTab: (tab: WholesalerTab) => void;
  setActiveRetailerId: (retailerId: string) => void;
  updateWholesalerCart: (productId: string, quantity: number) => void;
  clearWholesalerCart: () => void;
  updateRetailerCart: (productId: string, quantity: number) => void;
  clearRetailerCart: () => void;
  pushItemsToActiveCart: (items: CartItem[]) => void;
  reorderLastBasket: () => boolean;
  placeWholesalerPOSOrder: (params: {
    retailerId: string;
    paymentMode: PaymentMode;
    partialPaidAmount?: number;
    source?: 'Wholesaler POS' | 'AI Chirkut';
  }) => Order | null;
  placeRetailerOrder: (params: {
    paymentMode: PaymentMode;
    partialPaidAmount?: number;
  }) => Order | null;
  approveAndDispatchOrder: (orderId: string) => void;
  restockProduct: (productId: string, addedQty: number) => void;
  recordBakiPayment: (params: {
    retailerId: string;
    amount: number;
    method: BakiPaymentRecord['method'];
  }) => BakiPaymentRecord | null;
  applyMicroLoan: (retailerId: string, amount: number) => boolean;
  resetDemo: () => void;
}

const SohojPaikariContext = createContext<SohojPaikariContextValue | null>(null);

export function SohojPaikariProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SohojPaikariState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3800);
    },
    [dismissToast]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const activeRetailer = useMemo(
    () => state.retailers.find((r) => r.id === state.activeRetailerId) || state.retailers[0],
    [state.retailers, state.activeRetailerId]
  );

  const pendingOrdersCount = useMemo(
    () => state.orders.filter((o) => o.status === 'Pending Dispatch').length,
    [state.orders]
  );

  const setActiveRole = (activeRole: RoleView) => setState((prev) => ({ ...prev, activeRole }));

  const setActiveWholesalerTab = (activeWholesalerTab: WholesalerTab) =>
    setState((prev) => ({ ...prev, activeWholesalerTab }));

  const setActiveRetailerId = (activeRetailerId: string) =>
    setState((prev) => ({ ...prev, activeRetailerId }));

  const language: AppLanguage = state.language === 'bn' ? 'bn' : 'en';
  const t = UI_TEXT[language];

  const toggleLanguage = () =>
    setState((prev) => ({ ...prev, language: prev.language === 'bn' ? 'en' : 'bn' }));

  const joinCommunityPool = () => {
    let didJoin = false;
    setState((prev) => {
      if (prev.poolJoined || prev.communityPoolFilled >= 15) {
        return prev;
      }
      didJoin = true;
      const existing = prev.retailerCart.find((c) => c.productId === 'prod-miniket-rice');
      const nextCart = existing
        ? prev.retailerCart.map((c) =>
            c.productId === 'prod-miniket-rice' ? { ...c, quantity: c.quantity + 3 } : c
          )
        : [...prev.retailerCart, { productId: 'prod-miniket-rice', quantity: 3 }];
      return {
        ...prev,
        communityPoolFilled: 15,
        poolJoined: true,
        retailerCart: nextCart,
      };
    });
    if (didJoin) {
      showToast('Pool unlocked! Saved ৳750 at Tier-3 rate');
    }
  };

  const upsertCart = (cart: CartItem[], productId: string, quantity: number): CartItem[] => {
    if (quantity <= 0) {
      return cart.filter((c) => c.productId !== productId);
    }
    const existing = cart.find((c) => c.productId === productId);
    if (existing) {
      return cart.map((c) => (c.productId === productId ? { ...c, quantity } : c));
    }
    return [...cart, { productId, quantity }];
  };

  const updateWholesalerCart = (productId: string, quantity: number) => {
    setState((prev) => ({
      ...prev,
      wholesalerCart: upsertCart(prev.wholesalerCart, productId, quantity),
    }));
  };

  const clearWholesalerCart = () => setState((prev) => ({ ...prev, wholesalerCart: [] }));

  const updateRetailerCart = (productId: string, quantity: number) => {
    setState((prev) => {
      const nextCart = upsertCart(prev.retailerCart, productId, quantity);
      const removedPoolRice = productId === 'prod-miniket-rice' && quantity <= 0;
      return {
        ...prev,
        retailerCart: nextCart,
        communityPoolFilled: removedPoolRice ? 12 : prev.communityPoolFilled,
        poolJoined: removedPoolRice ? false : prev.poolJoined,
      };
    });
  };

  const clearRetailerCart = () =>
    setState((prev) => ({
      ...prev,
      retailerCart: [],
      communityPoolFilled: 12,
      poolJoined: false,
    }));

  const pushItemsToActiveCart = (items: CartItem[]) => {
    setState((prev) => {
      const targetKey = prev.activeRole === 'wholesaler' ? 'wholesalerCart' : 'retailerCart';
      let nextCart = [...prev[targetKey]];
      for (const item of items) {
        const existing = nextCart.find((c) => c.productId === item.productId);
        nextCart = upsertCart(
          nextCart,
          item.productId,
          (existing?.quantity || 0) + item.quantity
        );
      }
      return {
        ...prev,
        [targetKey]: nextCart,
        activeWholesalerTab: prev.activeRole === 'wholesaler' ? 'pos' : prev.activeWholesalerTab,
      };
    });
    showToast(`AI extracted ${items.length} item${items.length > 1 ? 's' : ''} to cart`);
  };

  const reorderLastBasket = (): boolean => {
    const lastOrder = state.orders.find((o) => o.retailerId === state.activeRetailerId);
    if (!lastOrder) return false;
    setState((prev) => ({
      ...prev,
      retailerCart: lastOrder.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
    }));
    return true;
  };

  const buildOrderItems = (cart: CartItem[], applyPoolTier3 = false): OrderItem[] => {
    const items: OrderItem[] = [];
    for (const c of cart) {
      const product = state.products.find((p) => p.id === c.productId);
      if (!product || c.quantity <= 0) continue;
      const tierCalc = getProductTierInfo(product, c.quantity);
      const unitPrice =
        applyPoolTier3 && product.id === 'prod-miniket-rice'
          ? product.tiers[2].unitPrice
          : tierCalc.unitPrice;
      const lineTotal = unitPrice * c.quantity;
      const middlemanTotal = product.middlemanPrice * c.quantity;
      items.push({
        productId: product.id,
        productName: product.name,
        unitLabel: product.unitLabel,
        quantity: c.quantity,
        unitPrice,
        middlemanPrice: product.middlemanPrice,
        lineTotal,
        lineSavings: Math.max(0, middlemanTotal - lineTotal),
      });
    }
    return items;
  };

  const placeWholesalerPOSOrder = (params: {
    retailerId: string;
    paymentMode: PaymentMode;
    partialPaidAmount?: number;
    source?: 'Wholesaler POS' | 'AI Chirkut';
  }): Order | null => {
    const retailer = state.retailers.find((r) => r.id === params.retailerId);
    const items = buildOrderItems(state.wholesalerCart);
    if (!retailer || items.length === 0) return null;

    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const middlemanBenchmarkTotal = items.reduce(
      (sum, i) => sum + i.middlemanPrice * i.quantity,
      0
    );
    const totalSaved = Math.max(0, middlemanBenchmarkTotal - subtotal);

    let paidAmount = subtotal;
    let bakiAdded = 0;

    if (params.paymentMode === 'full_baki') {
      paidAmount = 0;
      bakiAdded = subtotal;
    } else if (params.paymentMode === 'partial_baki') {
      const partial = Math.min(subtotal, Math.max(0, params.partialPaidAmount || 0));
      paidAmount = partial;
      bakiAdded = subtotal - partial;
    }

    const orderNum = 1001 + state.orders.length;
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      chalanNo: `SP-CH-2026-${orderNum}`,
      retailerId: retailer.id,
      retailerName: retailer.shopName,
      retailerLocation: retailer.location,
      items,
      subtotal,
      middlemanBenchmarkTotal,
      totalSaved,
      paymentMode: params.paymentMode,
      paidAmount,
      bakiAdded,
      status: 'Dispatched',
      source: params.source || 'Wholesaler POS',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        const ordered = items.find((i) => i.productId === p.id);
        return ordered ? { ...p, stock: Math.max(0, p.stock - ordered.quantity) } : p;
      }),
      retailers: prev.retailers.map((r) =>
        r.id === retailer.id
          ? {
              ...r,
              currentBaki: r.currentBaki + bakiAdded,
              totalOrdersCount: r.totalOrdersCount + 1,
              totalSavedVsMiddleman: r.totalSavedVsMiddleman + totalSaved,
            }
          : r
      ),
      orders: [newOrder, ...prev.orders],
      wholesalerCart: [],
    }));

    showToast(`Chalan ${newOrder.chalanNo} created · Inventory updated`);
    return newOrder;
  };

  const placeRetailerOrder = (params: {
    paymentMode: PaymentMode;
    partialPaidAmount?: number;
  }): Order | null => {
    const retailer = activeRetailer;
    const items = buildOrderItems(state.retailerCart, state.communityPoolFilled >= 15);
    if (!retailer || items.length === 0) return null;

    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const middlemanBenchmarkTotal = items.reduce(
      (sum, i) => sum + i.middlemanPrice * i.quantity,
      0
    );
    const totalSaved = Math.max(0, middlemanBenchmarkTotal - subtotal);

    let paidAmount = subtotal;
    let bakiAdded = 0;
    let walletDeducted = 0;

    if (params.paymentMode === 'wallet') {
      walletDeducted = Math.min(retailer.walletBalance, subtotal);
      paidAmount = walletDeducted;
      bakiAdded = subtotal - walletDeducted;
    } else if (params.paymentMode === 'full_baki') {
      paidAmount = 0;
      bakiAdded = subtotal;
    } else if (params.paymentMode === 'partial_baki') {
      const partial = Math.min(subtotal, Math.max(0, params.partialPaidAmount || 0));
      paidAmount = partial;
      bakiAdded = subtotal - partial;
    }

    const orderNum = 1001 + state.orders.length;
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      chalanNo: `SP-CH-2026-${orderNum}`,
      retailerId: retailer.id,
      retailerName: retailer.shopName,
      retailerLocation: retailer.location,
      items,
      subtotal,
      middlemanBenchmarkTotal,
      totalSaved,
      paymentMode: params.paymentMode,
      paidAmount,
      bakiAdded,
      status: 'Pending Dispatch',
      source: 'Retailer Portal',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      retailers: prev.retailers.map((r) =>
        r.id === retailer.id && walletDeducted > 0
          ? { ...r, walletBalance: Math.max(0, r.walletBalance - walletDeducted) }
          : r
      ),
      orders: [newOrder, ...prev.orders],
      retailerCart: [],
    }));

    showToast(`Order sent to Wholesaler · Saved ${formatBDT(totalSaved)}`);
    return newOrder;
  };

  const approveAndDispatchOrder = (orderId: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.status === 'Dispatched') return;

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'Dispatched' } : o
      ),
      products: prev.products.map((p) => {
        const ordered = order.items.find((i) => i.productId === p.id);
        return ordered ? { ...p, stock: Math.max(0, p.stock - ordered.quantity) } : p;
      }),
      retailers: prev.retailers.map((r) =>
        r.id === order.retailerId
          ? {
              ...r,
              currentBaki: r.currentBaki + order.bakiAdded,
              totalOrdersCount: r.totalOrdersCount + 1,
              totalSavedVsMiddleman: r.totalSavedVsMiddleman + order.totalSaved,
            }
          : r
      ),
    }));
    showToast('Order dispatched · Inventory updated');
  };

  const restockProduct = (productId: string, addedQty: number) => {
    if (addedQty <= 0) return;
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, stock: p.stock + addedQty } : p
      ),
    }));
    showToast(`Restocked +${addedQty} units`);
  };

  const recordBakiPayment = (params: {
    retailerId: string;
    amount: number;
    method: BakiPaymentRecord['method'];
  }): BakiPaymentRecord | null => {
    const retailer = state.retailers.find((r) => r.id === params.retailerId);
    if (!retailer || params.amount <= 0) return null;

    const paid = Math.min(retailer.currentBaki, params.amount);
    if (paid <= 0) return null;

    // Score boost: +6 to +18 points based on repayment ratio
    const ratio = paid / Math.max(1, retailer.currentBaki);
    const boost = Math.max(5, Math.round(ratio * 18));
    const newScore = Math.min(850, retailer.creditScore + boost);
    const tierInfo = getCreditTierFromScore(newScore);

    const record: BakiPaymentRecord = {
      id: `pay-${Date.now()}`,
      retailerId: retailer.id,
      retailerName: retailer.shopName,
      amount: paid,
      method: params.method,
      previousScore: retailer.creditScore,
      newScore,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      retailers: prev.retailers.map((r) =>
        r.id === retailer.id
          ? {
              ...r,
              currentBaki: Math.max(0, r.currentBaki - paid),
              creditScore: newScore,
              tier: tierInfo.tier,
              microLoanLimit: tierInfo.microLoanLimit,
              maxBakiLimit: tierInfo.maxBakiLimit,
              onTimeRate: Math.min(100, r.onTimeRate + 1),
            }
          : r
      ),
      bakiPayments: [record, ...prev.bakiPayments],
    }));

    showToast(`${formatBDT(paid)} Baki recorded · Credit score +${boost}`);
    return record;
  };

  const applyMicroLoan = (retailerId: string, amount: number): boolean => {
    const retailer = state.retailers.find((r) => r.id === retailerId);
    if (!retailer || amount <= 0) return false;
    const available = Math.max(0, retailer.microLoanLimit - retailer.activeLoanAmount);
    if (amount > available) return false;

    setState((prev) => ({
      ...prev,
      retailers: prev.retailers.map((r) =>
        r.id === retailerId
          ? {
              ...r,
              walletBalance: r.walletBalance + amount,
              activeLoanAmount: r.activeLoanAmount + amount,
            }
          : r
      ),
    }));
    showToast(`${formatBDT(amount)} micro-loan credited to wallet`);
    return true;
  };

  const resetDemo = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('sohoj_paikari_gemini_key');
      localStorage.removeItem('sohoj_paikari_bd_gemini_model');
    } catch {
      // Ignore
    }
    setState(getInitialDemoState());
    showToast('Demo reset to initial state', 'info');
  };

  return (
    <SohojPaikariContext.Provider
      value={{
        state,
        activeRetailer,
        pendingOrdersCount,
        language,
        t,
        toggleLanguage,
        joinCommunityPool,
        toasts,
        showToast,
        dismissToast,
        setActiveRole,
        setActiveWholesalerTab,
        setActiveRetailerId,
        updateWholesalerCart,
        clearWholesalerCart,
        updateRetailerCart,
        clearRetailerCart,
        pushItemsToActiveCart,
        reorderLastBasket,
        placeWholesalerPOSOrder,
        placeRetailerOrder,
        approveAndDispatchOrder,
        restockProduct,
        recordBakiPayment,
        applyMicroLoan,
        resetDemo,
      }}
    >
      {children}
    </SohojPaikariContext.Provider>
  );
}

export function useSohojPaikari() {
  const ctx = useContext(SohojPaikariContext);
  if (!ctx) throw new Error('useSohojPaikari must be used within SohojPaikariProvider');
  return ctx;
}
