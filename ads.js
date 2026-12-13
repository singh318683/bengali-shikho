/*
  AdMob for the iPhone app: one full-screen ad after a finished lesson.
  Does nothing in a web browser. Settings are in config.js (admob).
*/
(function () {
  'use strict';

  const CFG = (window.APP_CONFIG || {}).admob || {};
  const Cap = window.Capacitor;
  const AdMob = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.AdMob;
  const on = !!(AdMob && CFG.enabled && CFG.interstitialId);

  let ready = false;
  let loading = false;
  let canRequest = false;
  let lastShown = 0;
  let pending = null;       // what to do once the ad is closed
  let privacyNeeded = false;

  function load() {
    if (!canRequest || ready || loading) return;
    loading = true;
    // npa: non-personalised ads only, so the app never asks to track the user.
    AdMob.prepareInterstitial({ adId: CFG.interstitialId, isTesting: !!CFG.testing, npa: true })
      .then(() => { ready = true; }, (e) => { console.warn('Ad did not load', e); })
      .then(() => { loading = false; });
  }

  function closed() {
    const then = pending;
    pending = null;
    if (then) then();
    load();
  }

  async function start() {
    try {
      let info = await AdMob.requestConsentInfo();
      if (info.status === 'REQUIRED' && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
      privacyNeeded = info.privacyOptionsRequirementStatus === 'REQUIRED';
      canRequest = info.canRequestAds !== false;
    } catch (e) {
      console.warn('Consent check failed, no ads this time', e);
      return;
    }
    try {
      await AdMob.initialize({ maxAdContentRating: 'General' });
      await AdMob.addListener('interstitialAdDismissed', closed);
      await AdMob.addListener('interstitialAdFailedToShow', closed);
      load();
    } catch (e) { console.warn('Ads could not start', e); canRequest = false; }
  }

  window.ADS = {
    // Runs "then" right away, or after the ad is closed if one is shown.
    afterLesson(lessonsDone, then) {
      if (pending) return;                       // an ad is already on its way up
      const gap = (CFG.minGapSeconds == null ? 180 : CFG.minGapSeconds) * 1000;
      // No ad after someone's very first lesson, and never two close together.
      if (!on || !ready || lessonsDone < 2 || Date.now() - lastShown < gap) { then(); load(); return; }
      ready = false;
      lastShown = Date.now();
      pending = then;
      AdMob.showInterstitial().catch(closed);
    },
    privacyNeeded: () => privacyNeeded,
    showPrivacyOptions() { if (on) AdMob.showPrivacyOptionsForm().catch((e) => console.warn(e)); }
  };

  if (on) start();
})();
