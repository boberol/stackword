// Stackword Android app: ads (Google AdMob with Google's consent form) and in-app purchases (Google Play Billing).
// Runs only inside the native app; on the web and on claude.ai it does nothing, and the game plays without it.
// The game talks to this file only through window.Monet and two events: "monet:change" and "monet:grant".
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const AdMob = C.Plugins.AdMob;
  const Purchases = C.Plugins.NativePurchases;
  const CFG = window.STACKWORD_CONFIG;
  if (!AdMob || !Purchases || !CFG) return;

  const TEST = CFG.rewardedAdUnitId.startsWith('ca-app-pub-3940256099942544');
  const IDS = CFG.products;
  const HINTS = {[IDS.hints10]: 10, [IDS.hints30]: 30};
  const AD_FREE_KEY = 'stackword.adfree';

  const state = {
    adFree: localStorage.getItem(AD_FREE_KEY) === '1',
    products: {},               // removeAds / hints10 / hints30 -> {id, price}
    privacyRequired: false,     // show "Privacy & ad choices" in Settings
    adsReady: false,
    rewardedReady: false,
    interstitialReady: false,
    lastInterstitial: 0,
    levelsSinceAd: 0,
  };
  const emit = () => window.dispatchEvent(new CustomEvent('monet:change'));
  const grant = n => window.dispatchEvent(new CustomEvent('monet:grant', {detail: {hints: n}}));
  const setAdFree = v => { state.adFree = v; try { localStorage.setItem(AD_FREE_KEY, v ? '1' : '0'); } catch (e) {} emit(); };

  /* ---------- Ads ---------- */
  const once = (event, ms) => new Promise(resolve => {
    let handle = null, done = false;
    const finish = v => { if (done) return; done = true; if (handle) handle.remove(); clearTimeout(timer); resolve(v); };
    const timer = setTimeout(() => finish(false), ms);
    AdMob.addListener(event, () => finish(true)).then(h => { handle = h; if (done) h.remove(); });
  });
  async function loadRewarded() {
    if (!state.adsReady || state.rewardedReady) return;
    try { await AdMob.prepareRewardVideoAd({adId: CFG.rewardedAdUnitId, isTesting: TEST}); state.rewardedReady = true; emit(); }
    catch (e) { setTimeout(loadRewarded, 30000); }
  }
  async function loadInterstitial() {
    if (!state.adsReady || state.interstitialReady || state.adFree) return;
    try { await AdMob.prepareInterstitial({adId: CFG.interstitialAdUnitId, isTesting: TEST}); state.interstitialReady = true; }
    catch (e) { setTimeout(loadInterstitial, 60000); }
  }
  // Consent first (EEA, UK and other regions where it is required), then ads. Nothing loads before consent allows it.
  async function initAds() {
    try {
      let info = await AdMob.requestConsentInfo({});
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
      state.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
      emit();
      if (!info.canRequestAds) return;
      await AdMob.initialize({
        initializeForTesting: TEST,
        tagForChildDirectedTreatment: false,   // the app is not directed at children (audience 13+)
        tagForUnderAgeOfConsent: false,
        maxAdContentRating: 'ParentalGuidance',
      });
      state.adsReady = true;
      loadRewarded(); loadInterstitial(); emit();
    } catch (e) { emit(); }
  }

  /* ---------- Purchases ---------- */
  // Owned items: Remove ads is restored; any hint pack that was paid for but not yet delivered is delivered now.
  async function refreshOwned() {
    const {purchases} = await Purchases.getPurchases({productType: 'inapp'});
    let ownsRemoveAds = false;
    for (const p of purchases) {
      if (p.purchaseState && p.purchaseState !== '1') continue;           // pending payment: wait
      if (p.productIdentifier === IDS.removeAds) {
        ownsRemoveAds = true;
        if (p.isAcknowledged === false && p.purchaseToken) await Purchases.acknowledgePurchase({purchaseToken: p.purchaseToken}).catch(() => {});
      } else if (HINTS[p.productIdentifier] && p.purchaseToken) {
        try { await Purchases.consumePurchase({purchaseToken: p.purchaseToken}); grant(HINTS[p.productIdentifier] * (p.quantity || 1)); } catch (e) {}
      }
    }
    if (ownsRemoveAds !== state.adFree) setAdFree(ownsRemoveAds);       // also removes it again after a refund
  }
  async function initBilling() {
    try {
      const {isBillingSupported} = await Purchases.isBillingSupported();
      if (!isBillingSupported) return;
      const {products} = await Purchases.getProducts({productIdentifiers: [IDS.removeAds, IDS.hints10, IDS.hints30], productType: 'inapp'});
      for (const p of products) {
        const key = Object.keys(IDS).find(k => IDS[k] === p.identifier);
        if (key) state.products[key] = {id: p.identifier, price: p.priceString};
      }
      emit();
      await refreshOwned();
    } catch (e) { emit(); }
  }

  window.Monet = {
    get adFree() { return state.adFree; },
    get products() { return state.products; },
    get privacyRequired() { return state.privacyRequired; },
    canReward() { return state.adsReady && state.rewardedReady; },

    // Opt-in rewarded ad for one hint. Resolves true only if the player watched it to the reward.
    async showRewarded() {
      if (!this.canReward()) { loadRewarded(); return false; }
      state.rewardedReady = false;
      // showRewardVideoAd resolves the moment the reward is earned (the ad can still be on screen) and rejects if the
      // player closes the ad before that. Its result is the reward signal; the reward event alone can be missed.
      const closed = once('onRewardedVideoAdDismissed', 180000);
      let got = false;
      try { await AdMob.showRewardVideoAd(); got = true; } catch (e) {}
      if (got) await closed;   // hand the hint over once the ad is closed, so the player sees it arrive
      loadRewarded(); emit();
      return got;
    },

    // Called when the player taps Next after finishing level `index` (0-based). May show one interstitial.
    async betweenLevels(index) {
      state.levelsSinceAd++;
      if (state.adFree || !state.adsReady) return;
      if (index + 1 < CFG.interstitial.firstLevel) return;
      if (state.levelsSinceAd < CFG.interstitial.everyLevels) return;
      if (Date.now() - state.lastInterstitial < CFG.interstitial.minSeconds * 1000) return;
      if (!state.interstitialReady) { loadInterstitial(); return; }
      state.interstitialReady = false;
      try {
        const dismissed = once('interstitialAdDismissed', 90000);
        await AdMob.showInterstitial();
        await dismissed;
        state.lastInterstitial = Date.now(); state.levelsSinceAd = 0;
      } catch (e) {}
      loadInterstitial();
    },

    // Buy removeAds / hints10 / hints30. Resolves {status: 'ok'|'pending'|'cancelled'|'error', hints?}.
    async buy(key) {
      const id = IDS[key];
      if (!id) return {status: 'error'};
      try {
        const t = await Purchases.purchaseProduct({productIdentifier: id, productType: 'inapp', isConsumable: key !== 'removeAds', quantity: 1});
        if (t && t.purchaseState && t.purchaseState !== '1') return {status: 'pending'};
        if (key === 'removeAds') { setAdFree(true); return {status: 'ok'}; }
        // The plugin consumes the pack before resolving. If that failed, refreshOwned consumes it and delivers the
        // hints (once), instead of granting them here and again on the next launch.
        if (t && t.isAcknowledged === false) { await refreshOwned().catch(() => {}); return {status: 'ok'}; }
        return {status: 'ok', hints: HINTS[id]};
      } catch (e) {
        const code = String((e && (e.code || e.message)) || '');
        if (code.includes('USER_CANCELED')) return {status: 'cancelled'};
        if (code.includes('PENDING')) return {status: 'pending'};
        if (code.includes('ITEM_ALREADY_OWNED')) { await refreshOwned().catch(() => {}); return {status: 'ok'}; }
        return {status: 'error'};
      }
    },

    async restore() {
      try { await Purchases.restorePurchases().catch(() => {}); await refreshOwned(); return true; } catch (e) { return false; }
    },

    async showPrivacyOptions() {
      try { await AdMob.showPrivacyOptionsForm(); } catch (e) {}
      try { const info = await AdMob.requestConsentInfo({}); state.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED'; emit(); } catch (e) {}
    },
  };

  initBilling();
  initAds();
})();
