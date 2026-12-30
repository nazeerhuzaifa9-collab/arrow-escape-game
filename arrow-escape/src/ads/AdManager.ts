import { ADMOB_CONFIG, IS_DEV_AD_BUILD, getActiveAdUnitIds } from './admobConfig';

export type AdPlacement = 'level_next' | 'level_milestone' | 'end_of_run' | 'revive' | 'free_hints';
export type AdFormat = 'interstitial' | 'rewarded';

export interface PreviewAdRequest {
  id: string;
  format: AdFormat;
  placement: AdPlacement;
  adUnitId: string;
  testMode: boolean;
  rewardLabel?: string;
  resolve: (result: AdShowResult) => void;
}

export interface AdShowResult {
  shown: boolean;
  rewarded: boolean;
  source: 'capacitor' | 'webview_bridge' | 'preview_simulator' | 'skipped_cooldown';
}

interface CapacitorAdMobPlugin {
  prepareInterstitial?: (opts: { adId: string; isTesting?: boolean }) => Promise<void>;
  showInterstitial?: () => Promise<void>;
  prepareRewardVideoAd?: (opts: { adId: string; isTesting?: boolean }) => Promise<void>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number } | void>;
}

interface NativeWebViewAdsBridge {
  showInterstitial?: (adUnitId: string, isTest: boolean) => Promise<boolean> | boolean;
  showRewarded?: (adUnitId: string, isTest: boolean) => Promise<boolean> | boolean;
}

declare global {
  interface Window {
    Capacitor?: {
      Plugins?: {
        AdMob?: CapacitorAdMobPlugin;
      };
    };
    ArrowEscapeAds?: NativeWebViewAdsBridge;
    AndroidBridge?: NativeWebViewAdsBridge;
  }
}

export type PreviewListener = (request: PreviewAdRequest | null) => void;

class AdManagerService {
  /** Locked strictly to build environment: true only in local dev builds, false in release builds. */
  private readonly testMode: boolean = IS_DEV_AD_BUILD;
  private lastInterstitialAt = 0;
  private previewListener: PreviewListener | null = null;
  private activePreview: PreviewAdRequest | null = null;

  public isTestMode(): boolean {
    return this.testMode;
  }

  public registerPreviewListener(listener: PreviewListener | null): void {
    this.previewListener = listener;
  }

  public getRuntimeBridgeName(): 'capacitor' | 'webview_bridge' | 'preview_simulator' {
    if (typeof window === 'undefined') return 'preview_simulator';
    if (window.Capacitor?.Plugins?.AdMob?.showInterstitial) return 'capacitor';
    if (window.ArrowEscapeAds || window.AndroidBridge) return 'webview_bridge';
    return 'preview_simulator';
  }

  public shouldShowInterstitialForLevel(completedLevel: number): boolean {
    if (completedLevel <= 0) return false;
    if (completedLevel % ADMOB_CONFIG.rules.interstitialEveryLevels !== 0) return false;
    return this.isInterstitialOffCooldown();
  }

  public isInterstitialOffCooldown(): boolean {
    if (this.lastInterstitialAt === 0) return true;
    return Date.now() - this.lastInterstitialAt >= ADMOB_CONFIG.rules.interstitialCooldownMs;
  }

  public async showInterstitial(placement: AdPlacement): Promise<AdShowResult> {
    if (!this.isInterstitialOffCooldown()) {
      return { shown: false, rewarded: false, source: 'skipped_cooldown' };
    }

    const { interstitial } = getActiveAdUnitIds();
    const bridge = this.getRuntimeBridgeName();

    if (bridge === 'capacitor') {
      try {
        const plugin = window.Capacitor!.Plugins!.AdMob!;
        await Promise.race([
          (async () => {
            await plugin.prepareInterstitial?.({ adId: interstitial, isTesting: this.testMode });
            await plugin.showInterstitial?.();
          })(),
          new Promise<void>((_, reject) =>
            window.setTimeout(() => reject(new Error('ad_timeout')), 5000)
          ),
        ]);
        this.lastInterstitialAt = Date.now();
        return { shown: true, rewarded: false, source: 'capacitor' };
      } catch {
        // Safe fallback so gameplay never freezes
        return { shown: false, rewarded: false, source: 'capacitor' };
      }
    }

    if (bridge === 'webview_bridge') {
      try {
        const nativeBridge = window.ArrowEscapeAds ?? window.AndroidBridge;
        const ok = await nativeBridge?.showInterstitial?.(interstitial, this.testMode);
        if (ok !== false) {
          this.lastInterstitialAt = Date.now();
          return { shown: true, rewarded: false, source: 'webview_bridge' };
        }
        return { shown: false, rewarded: false, source: 'webview_bridge' };
      } catch {
        return { shown: false, rewarded: false, source: 'webview_bridge' };
      }
    }

    // Browser preview simulator (clearly labeled Preview Ad Slot)
    const result = await this.openPreviewSlot('interstitial', placement, interstitial);
    if (result.shown) {
      this.lastInterstitialAt = Date.now();
    }
    return result;
  }

  public async showRewarded(
    placement: AdPlacement,
    rewardLabel: string
  ): Promise<AdShowResult> {
    const { rewarded } = getActiveAdUnitIds();
    const bridge = this.getRuntimeBridgeName();

    if (bridge === 'capacitor') {
      try {
        const plugin = window.Capacitor!.Plugins!.AdMob!;
        await plugin.prepareRewardVideoAd?.({ adId: rewarded, isTesting: this.testMode });
        await plugin.showRewardVideoAd?.();
        return { shown: true, rewarded: true, source: 'capacitor' };
      } catch {
        return { shown: false, rewarded: false, source: 'capacitor' };
      }
    }

    if (bridge === 'webview_bridge') {
      try {
        const nativeBridge = window.ArrowEscapeAds ?? window.AndroidBridge;
        const ok = await nativeBridge?.showRewarded?.(rewarded, this.testMode);
        return { shown: Boolean(ok), rewarded: Boolean(ok), source: 'webview_bridge' };
      } catch {
        return { shown: false, rewarded: false, source: 'webview_bridge' };
      }
    }

    // Browser preview simulator
    return this.openPreviewSlot('rewarded', placement, rewarded, rewardLabel);
  }

  public completeActivePreview(rewarded: boolean): void {
    const req = this.activePreview;
    if (!req) return;
    this.activePreview = null;
    this.previewListener?.(null);
    req.resolve({
      shown: true,
      rewarded: req.format === 'rewarded' ? rewarded : false,
      source: 'preview_simulator',
    });
  }

  private openPreviewSlot(
    format: AdFormat,
    placement: AdPlacement,
    adUnitId: string,
    rewardLabel?: string
  ): Promise<AdShowResult> {
    if (!this.previewListener) {
      return Promise.resolve({
        shown: false,
        rewarded: format === 'rewarded',
        source: 'preview_simulator',
      });
    }

    return new Promise<AdShowResult>((resolve) => {
      const req: PreviewAdRequest = {
        id: `${format}-${Date.now()}`,
        format,
        placement,
        adUnitId,
        testMode: this.testMode,
        rewardLabel,
        resolve,
      };
      this.activePreview = req;
      this.previewListener?.(req);
    });
  }
}

export const adManager = new AdManagerService();
