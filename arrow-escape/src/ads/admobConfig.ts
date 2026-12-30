/**
 * Centralized Google AdMob configuration for Arrow Escape.
 *
 * Production Ad Unit IDs are locked in code for all release builds so users
 * cannot switch to test mode or disable ads. Official Google test IDs are
 * selected automatically ONLY during local Vite dev builds (`import.meta.env.DEV`).
 *
 * Note: Plain web browsers still display the clearly labeled Preview Ad Slot
 * simulator. Real AdMob ads serve only inside Android APK / AAB builds.
 */

export const IS_DEV_AD_BUILD: boolean = Boolean(import.meta.env.DEV);

export const ADMOB_CONFIG = {
  /** Reference App ID for AndroidManifest.xml / capacitor.config.ts */
  appIdReference: 'ca-app-pub-8268922218639431~9442110121',

  /** Locked Production Ad Unit IDs (all release / production builds) */
  production: {
    interstitial: 'ca-app-pub-8268922218639431/8779765144',
    rewarded: 'ca-app-pub-8268922218639431/2816992025',
  },

  /** Official Google Mobile Ads SDK Android Test Unit IDs (local dev builds only) */
  test: {
    interstitial: 'ca-app-pub-3940256099945544/1033173712',
    rewarded: 'ca-app-pub-3940256099945544/5224354917',
  },

  /** Ad placement frequency & cooldown guardrails */
  rules: {
    /** Trigger compact interstitial on moving to Next Level (with safe cooldown below) */
    interstitialEveryLevels: 1,
    /** Safe cooldown between interstitials so players never freeze or get spammed */
    interstitialCooldownMs: 12_000,
    /** Number of free hints granted per rewarded ad view */
    hintsPerReward: 3,
  },
} as const;

export function getActiveAdUnitIds(): {
  interstitial: string;
  rewarded: string;
  isTesting: boolean;
} {
  if (IS_DEV_AD_BUILD) {
    return {
      interstitial: ADMOB_CONFIG.test.interstitial,
      rewarded: ADMOB_CONFIG.test.rewarded,
      isTesting: true,
    };
  }
  return {
    interstitial: ADMOB_CONFIG.production.interstitial,
    rewarded: ADMOB_CONFIG.production.rewarded,
    isTesting: false,
  };
}
