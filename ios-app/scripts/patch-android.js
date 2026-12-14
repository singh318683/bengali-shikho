/*
  Native Android changes, after "npx cap add android" and on every "npm run sync:android":
    1. RECORD_AUDIO, MODIFY_AUDIO_SETTINGS (Capacitor requests both together),
       the advertising-id permission, and the AdMob app id.
       The app id is read from config.js (admob.androidAppId) so that file is the
       only place to paste the real Android AdMob app id.
    2. minSdk 24, compileSdk/targetSdk 36, versionCode 1, versionName from package.json.
    3. Native libraries stored uncompressed so the bundle is 16 KB page-size aligned.
    4. Adaptive icon and Android 12+ splash colors from ios-app/assets/icon-only.png.
       Splash background is #FBF6EE; the icon background is brand #A31621.
  Safe to run more than once.
*/
const fs = require('fs');
const path = require('path');

const androidDir = path.join(__dirname, '..', 'android');
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
const gradlePath = path.join(androidDir, 'app', 'build.gradle');
const variablesPath = path.join(androidDir, 'variables.gradle');
const stylesPath = path.join(resDir, 'values', 'styles.xml');
const launcherBgPath = path.join(resDir, 'values', 'ic_launcher_background.xml');
const configPath = path.join(__dirname, '..', '..', 'config.js');
const iconPath = path.join(__dirname, '..', 'assets', 'icon-only.png');

const ADMOB_META = 'com.google.android.gms.ads.APPLICATION_ID';
const BRAND = '#A31621';
const SPLASH = '#FBF6EE';
const ADAPTIVE_XML = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
const FOREGROUND_PX = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };

function fail(msg) { console.error('\nERROR: ' + msg + '\n'); process.exit(1); }
function read(p) { return fs.readFileSync(p, 'utf8'); }
function write(p, s) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); }

function androidAppId() {
  if (!fs.existsSync(configPath)) fail('Missing ' + configPath);
  const m = read(configPath).match(/androidAppId:\s*'([^']+)'/);
  if (!m) fail('config.js has no admob.androidAppId. That is the Android AdMob app id.');
  return m[1];
}

function ensurePermission(xml, name) {
  const tag = '<uses-permission android:name="' + name + '" />';
  if (xml.includes(name)) return xml;
  if (xml.includes('android.permission.INTERNET')) {
    return xml.replace(
      '<uses-permission android:name="android.permission.INTERNET" />',
      '<uses-permission android:name="android.permission.INTERNET" />\n    ' + tag
    );
  }
  return xml.replace('</manifest>', '    ' + tag + '\n</manifest>');
}

function patchManifest(appId) {
  if (!fs.existsSync(manifestPath)) fail('Missing ' + manifestPath + '. Run npx cap add android first.');
  let xml = read(manifestPath);
  xml = ensurePermission(xml, 'android.permission.RECORD_AUDIO');
  xml = ensurePermission(xml, 'android.permission.MODIFY_AUDIO_SETTINGS');
  xml = ensurePermission(xml, 'com.google.android.gms.permission.AD_ID');
  const meta = '<meta-data android:name="' + ADMOB_META + '" android:value="' + appId + '"/>';
  if (xml.includes(ADMOB_META)) {
    xml = xml.replace(
      new RegExp('(<meta-data\\s+android:name="' + ADMOB_META + '"\\s+android:value=")[^"]*("\\s*/>)'),
      '$1' + appId + '$2'
    );
  } else {
    xml = xml.replace(/<application\b[^>]*>/, (open) => open + '\n        ' + meta);
  }
  write(manifestPath, xml);
  console.log('AndroidManifest.xml patched (microphone, MODIFY_AUDIO_SETTINGS, AD_ID, AdMob app id).');
}

function patchSdkLevels() {
  if (!fs.existsSync(variablesPath)) { console.warn('No variables.gradle; SDK levels not checked.'); return; }
  let s = read(variablesPath);
  const next = s
    .replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 24')
    .replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36')
    .replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36');
  if (next !== s) write(variablesPath, next);
  console.log('SDK levels: min 24, compile/target 36.');
}

function patchVersion() {
  if (!fs.existsSync(gradlePath)) fail('No app/build.gradle; version was not set.');
  const pkgPath = path.join(__dirname, '..', 'package.json');
  const version = JSON.parse(read(pkgPath)).version;
  if (!version) fail('ios-app/package.json has no version.');
  let s = read(gradlePath);
  const next = s
    .replace(/versionCode\s+\d+/, 'versionCode 1')
    .replace(/versionName\s+"[^"]*"/, 'versionName "' + version + '"');
  if (!/versionCode\s+1/.test(next) || !next.includes('versionName "' + version + '"')) {
    fail('Could not set versionCode 1 and versionName "' + version + '" in app/build.gradle.');
  }
  if (next !== s) write(gradlePath, next);
  console.log('App version: versionCode 1, versionName ' + version + '.');
}

function patch16Kb() {
  if (!fs.existsSync(gradlePath)) { console.warn('No app/build.gradle; 16 KB packaging not set.'); return; }
  let s = read(gradlePath);
  if (s.includes('useLegacyPackaging')) { console.log('16 KB packaging already set.'); return; }
  const block = `
    // 16 KB page size: keep native libs uncompressed so they stay zip-aligned.
    packaging {
        jniLibs {
            useLegacyPackaging = false
        }
    }`;
  if (!s.includes('buildTypes')) fail('app/build.gradle has no buildTypes block to attach packaging to.');
  s = s.replace(/buildTypes\s*\{[\s\S]*?\n    \}/, (m) => m + block);
  if (!s.includes('useLegacyPackaging')) fail('Could not add packaging.jniLibs.useLegacyPackaging to app/build.gradle.');
  write(gradlePath, s);
  console.log('16 KB page-size packaging enabled.');
}

function patchColors() {
  const day = path.join(resDir, 'values', 'bengali_colors.xml');
  const night = path.join(resDir, 'values-night', 'bengali_colors.xml');
  write(day, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="splash_background">${SPLASH}</color>
    <color name="colorPrimary">${BRAND}</color>
    <color name="colorPrimaryDark">#6E0F17</color>
    <color name="colorAccent">#F2A93B</color>
</resources>
`);
  write(night, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="splash_background">${BRAND}</color>
</resources>
`);
  if (fs.existsSync(launcherBgPath)) {
    let s = read(launcherBgPath);
    s = s.replace(/#[0-9A-Fa-f]{6,8}/, BRAND);
    write(launcherBgPath, s);
  } else {
    write(launcherBgPath, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${BRAND}</color>
</resources>
`);
  }
  console.log('Brand and splash colors written.');
}

function patchSplashTheme() {
  if (!fs.existsSync(stylesPath)) { console.warn('No styles.xml; Android 12 splash theme not set.'); return; }
  let s = read(stylesPath);
  const style = `    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">@color/splash_background</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>`;
  if (s.includes('name="AppTheme.NoActionBarLaunch"')) {
    s = s.replace(/<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/, style.trim());
  } else {
    s = s.replace('</resources>', style + '\n</resources>');
  }
  const noActionBar = `    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>`;
  if (s.includes('name="AppTheme.NoActionBar"')) {
    s = s.replace(/<style name="AppTheme\.NoActionBar"[\s\S]*?<\/style>/, noActionBar.trim());
  }
  write(stylesPath, s);
  console.log('Android 12+ splash theme patched.');
}

function writeAdaptiveXml() {
  const dir = path.join(resDir, 'mipmap-anydpi-v26');
  fs.mkdirSync(dir, { recursive: true });
  write(path.join(dir, 'ic_launcher.xml'), ADAPTIVE_XML);
  write(path.join(dir, 'ic_launcher_round.xml'), ADAPTIVE_XML);
}

async function writeForegrounds() {
  if (!fs.existsSync(iconPath)) fail('Missing ' + iconPath);
  let sharp;
  try { sharp = require('sharp'); } catch (e) {
    fail('sharp is not installed. Run npm install in ios-app (it comes with @capacitor/assets).');
  }
  for (const [density, px] of Object.entries(FOREGROUND_PX)) {
    const dest = path.join(resDir, 'mipmap-' + density, 'ic_launcher_foreground.png');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await sharp(iconPath).resize(px, px).png().toFile(dest);
  }
  writeAdaptiveXml();
  console.log('Adaptive icon foreground written from icon-only.png.');
}

async function main() {
  if (!fs.existsSync(androidDir)) fail('Missing ios-app/android. Run npm run add:android first.');
  patchManifest(androidAppId());
  patchSdkLevels();
  patch16Kb();
  patchVersion();
  patchColors();
  patchSplashTheme();
  await writeForegrounds();
}

main().catch((e) => fail(e && e.stack ? e.stack : e));
