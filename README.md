# Bengali Shikho (web prototype, version 2)

A static web app for testing a speaking-first Bengali course before building the Android/iOS app.
It teaches listening, understanding and speaking. Learners do not need to read Bengali script.
No build step and no dependencies. Progress is saved in each tester's own browser.

## What is in it
- 25 lessons in four levels: First conversations, Family, Daily life, Festivals and fun
- Each lesson: learn cards (hear it, see it spelled the English way, see the meaning), then practice
- Practice types: listen and pick the meaning, pick how to say something, listen and pick the reply (small conversations), and "Now you say it"
- Normal and Slow audio buttons for every phrase
- Speaking practice: record yourself, play it back, or compare with the model voice. Nothing is scored automatically; learners judge for themselves
- Checkpoint reviews, streak and XP, sequential unlocking
- A "Content review" screen for a native speaker (Testing tools > Open the content review list)
- Bengali script is hidden by default. Turn it on in Testing tools > Show Bengali script

## Audio
The app plays files from the `audio` folder. Each phrase has two files named from its "said as" text, for example `nomoshkar.mp3` and `nomoshkar-slow.mp3`.
1. Generate the audio for every phrase (`python make_audio.py`, using the same edge-tts approach as the Gujarati, Punjabi, Telugu and Tamil apps, or real recordings from a native speaker). This should create an `audio` folder.
2. Put that folder next to `index.html`.
3. Keep `useRecordedAudio: true` in `config.js`.

To replace a file with a real human recording, save it under the same file name.

The `audio` folder in this repo already has a normal and a slow file for every phrase. If a file is missing, Listen/Slow falls back to the phone's built-in voice, which most iPhones lack for Bengali.

## Put it on GitHub and Vercel
Upload everything to a GitHub repository, then import that repository in Vercel with Framework Preset "Other" and no build command. Every push redeploys automatically.

## iOS app
The `ios-app` folder wraps this web app as a real iPhone app. See `ios-app/README-ios.md`.

## Android app
The same `ios-app` folder wraps this web app as an Android app with Capacitor 8 (the same major version as iOS). Lessons, fonts, the font license, and audio are bundled, so the app works offline. Build it on Windows in Android Studio. The iPhone project is still built on a Mac.

Application id: `com.ikshana.bengalishikho`. minSdk 24, compileSdk and targetSdk 36.

### What you need
- Node.js 22 or newer (`node -v`)
- The latest Android Studio, which includes the JDK and the current Android Gradle Plugin
- A Play Console account when you are ready to ship

### First-time setup
In a terminal, from the `ios-app` folder:

```
npm install
npm run sync:android
```

`sync:android` copies the web app into `www` (that folder is generated and not committed), copies it into the Android project, and runs `scripts/patch-android.js`. The patch sets the microphone permission, the advertising-id permission, and the AdMob app id.

If `ios-app/android` is not there yet (a fresh machine that has not cloned this branch's Android project):

```
npm install
npm run add:android
```

Then in Android Studio: File > Open, and choose the `ios-app/android` folder (not the repo root). Let Gradle sync. Run on a phone or emulator.

### Signed app bundle for Play
Store text, Data safety answers, and the content-rating choices are in `docs/play-store-listing.md`. `npm run sync:android` sets versionCode 1 and versionName from `ios-app/package.json` (1.1.0). Leave `admob.testing` false for the store build.

1. Build > Generate Signed App Bundle / APK > Android App Bundle.
2. Create an upload keystore, or choose the one you already use. Keep the keystore and passwords out of git.
3. Upload the `.aab`. Play App Signing signs the copy users download.

### AdMob ids
The live Android app id and interstitial are in `config.js` (`admob.androidAppId`, `admob.androidInterstitialId`). The iOS unit stays `admob.interstitialId`. Do not reuse one platform's unit on the other.

`admob.testing: true` requests Google's sample ads and does not send the live Android unit. Set it to `false` only for the store build, then `npm run sync:android`. Never tap your own live ads.

If you change `androidAppId`, run this from `ios-app` so the manifest matches:

```
npm run sync:android
```

In AdMob > Privacy & messaging, create the European consent message for the Android app, or the consent form is never shown.

### Check these on a phone
- Listen and Slow play (media volume, not the ringer)
- Lesson audio starts when a card appears
- Record asks for the microphone once, then Stop, Play mine, and Compare work
- The Continue bar sits above the gesture bar and the 3-button navigation bar
- Airplane mode: the app still works
- Leaving the results screen can show one ad

## Change the lessons
All content is in `data/bengali.js`. Each phrase is one line. If you change a phrase's "said as" text, its audio file name changes too, so audio needs to be regenerated for that line.
`data/items.json` is the flat word list `make_audio.py` reads — regenerate it if you add or remove lessons (it should always match `data/bengali.js`).

## A note on the content
This first pass of lessons was drafted, not sourced from a native speaker. It uses West Bengal (India) colloquial Bengali throughout (e.g. `jol` for water, not the Bangladeshi `pani`), to match the `bn-IN` voice used for audio generation. Many phrases are flagged `needsCheck: true` in `data/bengali.js` — including the grandparent/family terms, which can vary by family and region — for a native speaker to review before this goes near real testers or the App Store. Use Testing tools > Open the content review list on the home screen to see them all in one place.

## Testing tools
On the home screen, open "Testing tools" to unlock all lessons, show the Bengali script, or reset progress.

## What to measure with testers
- How many finish lesson 1, and how many return the next day
- Which lessons people abandon
- Whether the audio is clear and the speed comfortable
- Whether recording themselves feels useful
- Whether they would pay, and for what
