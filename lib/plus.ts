import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';

import { useApp } from '@/lib/store';

/**
 * Scarlet Thread Plus: one subscription that unlocks every episode. Reading, the feed, the
 * reader, feelings, saving and the daily verse stay free forever: the paywall only ever
 * appears after someone has watched the free episodes and wants the next one.
 *
 * Purchases go through RevenueCat (react-native-purchases), which needs a development or
 * App Store build. In Expo Go, on the web, or with no key set, the paywall still renders and a
 * debug build lets you grant Plus locally to try the flow. See docs/MONETIZATION.md.
 */
export const ENTITLEMENT = 'plus';
export const PLAN_IDS = { yearly: 'st_plus_yearly', monthly: 'st_plus_monthly' } as const;

export type Plan = {
  id: 'yearly' | 'monthly';
  title: string;
  price: string;
  per: string;
  note?: string;
  pkg?: PurchasesPackage;
};

/** Shown until the store's own prices arrive. Keep in step with App Store Connect and Play. */
export const PLANS: Plan[] = [
  { id: 'yearly', title: 'Yearly', price: '$29.99', per: 'per year', note: '7 days free, then $2.50 a month' },
  { id: 'monthly', title: 'Monthly', price: '$4.99', per: 'per month' },
];

const KEY = Platform.select({ ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY, android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY });

export const purchasesSupported = Platform.OS !== 'web' && !isRunningInExpoGo() && !!KEY;

type Purchases = typeof import('react-native-purchases').default;
let client: Purchases | null = null;

function purchases(): Purchases | null {
  if (!purchasesSupported) return null;
  if (!client) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    client = require('react-native-purchases').default as Purchases;
    client.configure({ apiKey: KEY! });
    client.addCustomerInfoUpdateListener(apply);
  }
  return client;
}

const apply = (info: CustomerInfo) => {
  const on = !!info.entitlements.active[ENTITLEMENT];
  if (useApp.getState().plus !== on) useApp.getState().set({ plus: on });
};

/** Call once at launch: connects to the store and refreshes the entitlement. */
export async function startPurchases() {
  const p = purchases();
  if (!p) return;
  try {
    apply(await p.getCustomerInfo());
  } catch (e) {
    console.warn('[plus] customer info:', e);
  }
}

/** The plans with live store prices when available, the fallback list otherwise. */
export async function loadPlans(): Promise<Plan[]> {
  const p = purchases();
  if (!p) return PLANS;
  try {
    const offerings = await p.getOfferings();
    const packages = offerings.current?.availablePackages ?? [];
    return PLANS.map((plan) => {
      const pkg = packages.find((x) => x.product.identifier === PLAN_IDS[plan.id]) ?? packages.find((x) => x.packageType === (plan.id === 'yearly' ? 'ANNUAL' : 'MONTHLY'));
      return pkg ? { ...plan, price: pkg.product.priceString, pkg } : plan;
    });
  } catch (e) {
    console.warn('[plus] offerings:', e);
    return PLANS;
  }
}

export type PurchaseResult = { ok: true } | { ok: false; message: string | null };

/** Buys a plan. A cancelled sheet comes back as ok:false with no message. */
export async function buy(plan: Plan): Promise<PurchaseResult> {
  const p = purchases();
  if (!p) {
    if (__DEV__) {
      // Debug builds, Expo Go and the web: grant Plus locally so the whole flow can be tried.
      console.warn('[plus] no store here; granting Plus locally (debug only)');
      useApp.getState().set({ plus: true });
      return { ok: true };
    }
    return { ok: false, message: 'Purchases work in the App Store version of the app.' };
  }
  if (!plan.pkg) return { ok: false, message: 'That plan isn’t available right now. Try again in a moment.' };
  try {
    const { customerInfo } = await p.purchasePackage(plan.pkg);
    apply(customerInfo);
    return useApp.getState().plus ? { ok: true } : { ok: false, message: 'The purchase went through but Plus didn’t unlock. Try Restore purchases.' };
  } catch (e) {
    const err = e as { userCancelled?: boolean; message?: string };
    return { ok: false, message: err.userCancelled ? null : (err.message ?? 'Something went wrong with the purchase.') };
  }
}

export async function restore(): Promise<PurchaseResult> {
  const p = purchases();
  if (!p) return { ok: false, message: __DEV__ ? 'Nothing to restore outside the App Store build.' : 'Restore works in the App Store version of the app.' };
  try {
    apply(await p.restorePurchases());
    return useApp.getState().plus ? { ok: true } : { ok: false, message: 'No Plus subscription was found for this Apple ID.' };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
