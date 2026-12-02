# Releasing Stackword on Google Play

Everything code-side is done. These steps need your accounts, so only you can do them. `npm run check:release` tells you what's still missing.

## 1. AdMob (ads) ✅ IDs added
1. ✅ AdMob app and two ad units created, IDs in `config/monetization.json`.
2. ⬜ In AdMob → **Privacy & messaging** → **European regulations** → **Create message**: pick the Stackword app, add your privacy policy URL (step 2), choose the languages English, Polish and Spanish, and **Publish**. Without a published message, players in the EEA/UK get no consent form and see very few ads.
3. Only `npm run android:bundle` uses your real ad units. The debug APK (`npm run android:apk`) always shows Google's test ads, so you can play it freely. Never tap ads in a build from Google Play on your own phone: AdMob can suspend the account.

## 2. Privacy policy ✅ email added
Google Play needs a public URL. The free way is GitHub Pages:
1. The file has to be on GitHub's `main` branch first: merge the `feat/android-app` branch (or just `docs/privacy-policy.html`) into `main` and push.
2. On github.com open **boberol/stackword → Settings → Pages**.
3. Under **Build and deployment**: Source **Deploy from a branch**, Branch **main**, folder **/docs**, then **Save**.
4. Wait 1–2 minutes and open `https://boberol.github.io/stackword/privacy-policy.html`. That's the URL for Play Console and the AdMob consent message.
Free Pages only works on a **public** repo. If you want to keep the code private, put the policy anywhere else that's public (a Google Sites page or your own website) and use that URL.

## 3. Upload key (signing)
The upload key proves to Google that new versions come from you. Do this once.
1. Open PowerShell and run (keytool comes with Java, which you already have):
   ```
   keytool -genkeypair -v -keystore $HOME\stackword-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. It asks for a **keystore password** (twice), then your name, organisation and country (any honest values; they are not shown to players), then `yes` to confirm. If it asks for a separate key password, press Enter to reuse the same one.
3. Create the file `android/keystore.properties` with this content (it's git-ignored, so it never gets committed):
   ```
   storeFile=C:/Users/Borys/stackword-upload.jks
   storePassword=YOUR_PASSWORD
   keyAlias=upload
   keyPassword=YOUR_PASSWORD
   ```
4. Back up `stackword-upload.jks` and the password somewhere safe (a password manager or a USB stick). If you lose them, Google can reset the upload key, but it takes a few days.

## 4. Build the release bundle
```
npm run android:bundle
```
Output: `android/app/build/outputs/bundle/release/app-release.aab`. Raise `versionCode` in `android/app/build.gradle` before every new upload.

## 5. Play Console
1. Create the app: name **Stackword**, game, free, default language English (US).
2. **Monetize with Play → Products → One-time products** (older name: In-app products). Play Console keeps this page locked until a build with Billing is uploaded, so first do step 4, then go to **Test and release → Testing → Internal testing → Create new release**, upload the `.aab` and **Save** (a saved draft is enough). Then come back and create:
   - `remove_ads`: "Remove ads". Suggested price: about 2.99 USD.
   - `hints_10`: "10 hints". Suggested price: about 0.99 USD.
   - `hints_30`: "30 hints". Suggested price: about 1.99 USD.
   The IDs must match exactly and can never be reused, even after deleting a product. Play doesn't ask whether a product is consumable: the app consumes the hint packs and keeps Remove ads. Activate each product after adding its price.
3. **App content**: fill in privacy policy URL, ads (yes), advertising ID, app access (no login), target audience 13+, content rating and Data safety. All answers are in `store/data-safety.md`.
4. **Store listing**: copy texts from `store/listing.json` (add Polish and Spanish translations), upload `store/art/play-icon-1024.png` (as 512×512), `store/art/feature-graphic.png` and screenshots.
5. **License testing** (Setup → License testing): add your Google account so test purchases are free.

## 6. Test, then closed testing (required for new personal accounts)
1. Upload the `.aab` to **Internal testing**, install from the opt-in link, and check:
   - the consent form appears, if you're in the EEA/UK;
   - a rewarded ad gives +1 hint;
   - an interstitial shows only after level 6+, when you tap Next;
   - each purchase works, Restore purchases works, and Remove ads stops interstitials.
2. Take 2–8 phone screenshots from this build for the listing.
3. Create a **Closed testing** track, invite **at least 12 testers**, and keep them opted in for **14 days in a row**. Then apply for production access in the Dashboard.

## 7. Launch
Promote the tested build to **Production**, roll out (a staged rollout such as 20% is safer), and add an `app-ads.txt` file to your website if you list one.
