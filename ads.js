/*
  AdMob for the native apps: one full-screen ad after every finished lesson.
  Does nothing in a web browser. Settings are in config.js (admob).
*/
(function () {
  'use strict';

  const CFG = (window.APP_CONFIG || {}).admob || {};
  const Cap = window.Capacitor;
  const AdMob = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.AdMob;
  // Google's Android interstitial demo unit. Used only while admob.testing is true.
  const ANDROID_TEST_INTERSTITIAL = 'ca-app-pub-3940256099942544/1033173712';
  const platform = (Cap && typeof Cap.getPlatform === 'function') ? Cap.getPlatform() : 'web';
  const testing = !!CFG.testing;
  const liveId = platform === 'android' ? CFG.androidInterstitialId : CFG.interstitialId;
  // Testing must not send the live Android unit. On a device the plugin already
  // treats as a test device (emulators), isTesting still loads whatever adId we pass.
  const adId = (testing && platform === 'android') ? ANDROID_TEST_INTERSTITIAL : liveId;
  const on = !!(AdMob && CFG.enabled && adId);

  let ready = false;
  let loading = false;
  let canRequest = false;
  let pending = null;       // what to do once the ad is closed
  let privacyNeeded = false;

  function load() {
    if (!canRequest || ready || loading) return;
    loading = true;
    // npa: non-personalised ads only, so the app never asks to track the user.
    AdMob.prepareInterstitial({ adId: adId, isTesting: testing, npa: true })
      .then(() => { ready = true; console.log('Ads: ad loaded'); }, (e) => { console.warn('Ads: ad did not load: ' + (e && e.message)); })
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
      // Fails when AdMob has no consent message set up yet, or with no network.
      // Carry on with non-personalised ads; Google limits them where consent is required.
      console.warn('Ads: consent check failed: ' + (e && e.message));
      canRequest = true;
    }
    try {
      await AdMob.initialize({ maxAdContentRating: 'General' });
      await AdMob.addListener('interstitialAdDismissed', closed);
      await AdMob.addListener('interstitialAdFailedToShow', closed);
      load();
    } catch (e) { console.warn('Ads: could not start: ' + (e && e.message)); canRequest = false; }
  }

  window.ADS = {
    // Runs "then" right away, or after the ad is closed if one is shown.
    afterLesson(then) {
      if (pending) return;                       // an ad is already on its way up
      if (!on || !ready) {
        if (on) console.log('Ads: no ad ready yet');
        then(); load(); return;
      }
      ready = false;
      pending = then;
      AdMob.showInterstitial().catch(closed);
    },
    privacyNeeded: () => privacyNeeded,
    showPrivacyOptions() { if (on) AdMob.showPrivacyOptionsForm().catch((e) => console.warn(e)); }
  };

  if (on) start();
})();
