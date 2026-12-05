import type { PriceTier, Product } from '../types/sohojPaikari';

/**
 * Formats a number in Bangladeshi Taka (৳) using Indian/Bangladeshi numbering system (e.g., ৳1,00,000).
 */
export function formatBDT(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat('en-IN').format(Math.abs(rounded));
  return rounded < 0 ? `-৳${formatted}` : `৳${formatted}`;
}

export function formatCompactBDT(amount: number): string {
  if (amount >= 100000) {
    return `৳${(amount / 100000).toFixed(2)}L`;
  }
  if (amount >= 1000) {
    return `৳${(amount / 1000).toFixed(1)}K`;
  }
  return formatBDT(amount);
}

/**
 * Returns the active tier and unit price for a given product and quantity.
 */
export function getProductTierInfo(
  product: Product,
  quantity: number
): {
  activeTier: PriceTier;
  tierIndex: number;
  unitPrice: number;
  nextTier: PriceTier | null;
  unitsToNextTier: number;
  savingsPerUnit: number;
} {
  const qty = Math.max(1, quantity);
  let tierIndex = 0;

  for (let i = 0; i < product.tiers.length; i++) {
    const tier = product.tiers[i];
    if (qty >= tier.minQty && (tier.maxQty === null || qty <= tier.maxQty)) {
      tierIndex = i;
      break;
    }
  }

  const activeTier = product.tiers[tierIndex];
  const nextTier = tierIndex < product.tiers.length - 1 ? product.tiers[tierIndex + 1] : null;
  const unitsToNextTier = nextTier ? Math.max(0, nextTier.minQty - qty) : 0;
  const savingsPerUnit = Math.max(0, product.middlemanPrice - activeTier.unitPrice);

  return {
    activeTier,
    tierIndex,
    unitPrice: activeTier.unitPrice,
    nextTier,
    unitsToNextTier,
    savingsPerUnit,
  };
}

export function getRetailMrp(product: Product): number {
  return product.retailMrp ?? Math.round(product.middlemanPrice * 1.07);
}

export function getCreditTierFromScore(score: number): {
  tier: 'Platinum Tier' | 'Gold Tier' | 'Silver Tier' | 'Starter Watchlist';
  microLoanLimit: number;
  maxBakiLimit: number;
} {
  if (score >= 800) {
    return { tier: 'Platinum Tier', microLoanLimit: 100000, maxBakiLimit: 75000 };
  }
  if (score >= 730) {
    return { tier: 'Gold Tier', microLoanLimit: 60000, maxBakiLimit: 40000 };
  }
  if (score >= 650) {
    return { tier: 'Silver Tier', microLoanLimit: 35000, maxBakiLimit: 25000 };
  }
  return { tier: 'Starter Watchlist', microLoanLimit: 0, maxBakiLimit: 10000 };
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
