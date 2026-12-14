/* Settings you can change without touching the app code. */
window.APP_CONFIG = {
  // Changing the suffix clears everyone's saved progress (do this if you reorder lessons).
  storageKey: 'bengali-shikho-v2',

  // true  = play the recorded/generated files in /audio (recommended).
  // false = use the phone's built-in voice, which most iPhones do not have for Bengali.
  useRecordedAudio: true,
  audioDir: 'audio/',

  // Shows the "Testing tools" section on the home screen (unlock lessons, review list, reset).
  // Set to false for the public App Store release.
  showTestingTools: false,

  // Paste a Google Form / Tally / email link here to show a "Send feedback" button to testers.
  // Example: 'https://forms.gle/xxxx' or 'mailto:you@example.com?subject=Bengali%20app%20feedback'
  feedbackUrl: '',

  // Ads in the native apps (the website never shows them).
  // iOS reads interstitialId. Android reads androidAppId and androidInterstitialId.
  // TODO(Neetu): replace the two android* ids with the real Android AdMob app id
  // and interstitial unit before the Play Store release. The values below are
  // Google's official Android demo ids, so they always serve test ads.
  // androidAppId is copied into the manifest by ios-app/scripts/patch-android.js.
  // After changing it, run:  cd ios-app && npm run sync:android
  admob: {
    enabled: true,
    // true = Google's sample ads. Set to false ONLY for the store build.
    // Never tap your own real ads; AdMob can suspend the account for it.
    testing: false,
    interstitialId: 'ca-app-pub-7991398343029209/8556584073',
    androidAppId: 'ca-app-pub-3940256099942544~3347511713',
    androidInterstitialId: 'ca-app-pub-3940256099942544/1033173712'
  }
};
