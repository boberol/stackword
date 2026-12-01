# Google Play readiness checklist: Stackword (Android)

Checked against Google Play's requirements as of **1 December 2026**. ✅ = handled in this repo · ⬜ = needs you (accounts, IDs, forms) · ⚠️ = decision or caveat.
`npm run check:release` enforces the ✅ code items and refuses a release build until the ⬜ code items are filled in.

## Technical requirements

| Requirement | Status | How |
|---|---|---|
| Target API level: new apps and updates must target **Android 16 (API 36)** | ✅ | `android/variables.gradle`: targetSdk 36, compileSdk 36 (gated in check-release) |
| Upload format: **Android App Bundle (.aab)** | ✅ | `npm run android:bundle` runs `bundleRelease` |
| Play App Signing + upload key | ⬜ | Create an upload key (store/RELEASE.md step 3); Play keeps the app-signing key |
| **Play Billing Library 8 or newer** for in-app purchases | ✅ | `@capgo/native-purchases` ships Billing **9.1** (gated in check-release) |
| Digital goods must use Google Play Billing | ✅ | Remove ads and hint packs are Play in-app products; no other payment path |
| 64-bit / 16 KB page sizes | ✅ | No native code of our own; Capacitor and Google SDKs ship compliant libraries. Confirm in Play Console → App bundle explorer after the first upload |
| Edge-to-edge (enforced for apps targeting 35+) | ✅ | Capacitor SystemBars `insetsHandling: native` insets the game below the system bars |
| Large screens: orientation and resizing not locked (ignored on tablets for API 36 apps) | ✅ | No orientation lock; the layout is responsive (tested 320 to 1440 px wide) |
| Backup rules declared | ✅ | `data_extraction_rules.xml` / `backup_rules.xml` back up only game progress |
| Works offline, no remote code | ✅ | Game and fonts are bundled; no Google Fonts or remote scripts in the app (CSP blocks them) |
| versionCode raised for every upload | ⬜ | `android/app/build.gradle` (currently 1) |

## Ads policy ([Disruptive ads](https://support.google.com/googleplay/android-developer/answer/12271244), [Ads](https://support.google.com/googleplay/android-developer/answer/9857753))

| Rule | Status | How |
|---|---|---|
| No interstitials at app launch, before the splash screen, on exit, or unexpectedly during play | ✅ | Interstitials only after the player finishes a level and taps **Next** (`Monet.betweenLevels`) |
| Not at the start of the first levels | ✅ | Never in levels 1–5 (`firstLevel: 6`) |
| Frequency capping | ✅ | At most once every 3 finished levels **and** every 150 s; never after Remove ads; never around the daily puzzle |
| Rewarded ads must be opt-in and clearly labelled | ✅ | Only from the "Get more hints" sheet, button "Watch a short ad · +1 hint"; reward given only after the reward event |
| Ads must be closable, no accidental-click layouts, no ads disguised as content | ✅ | Google's full-screen formats only (closable by the SDK); no banners or native ads inside the game UI |
| Ad content suitable for the audience | ✅ | `maxAdContentRating: ParentalGuidance` |
| Declare "Contains ads" | ⬜ | Play Console → App content → Ads → Yes |
| Advertising ID declaration | ⬜ | App content → Advertising ID → Yes: advertising, analytics (SDK adds the `AD_ID` permission) |

## User data and privacy ([User data policy](https://support.google.com/googleplay/android-developer/answer/10144311))

| Rule | Status | How |
|---|---|---|
| Privacy policy: in-app link not required, but a **public URL** in Play Console is required for apps with ads | ⬜ | `docs/privacy-policy.html` (EN/PL/ES). Put your contact email in it and publish it (e.g. GitHub Pages from `/docs`), then paste the URL in Play Console |
| Privacy policy accurately describes the data | ✅ | Matches the code: local progress only; AdMob data per Google's SDK disclosure; Play handles payments |
| Consent for personalised ads in EEA/UK/CH (Google's **certified CMP** requirement) | ✅ | Google UMP consent form runs before any ad loads; ads only when `canRequestAds` |
| Users can change consent later | ✅ | Settings → **Privacy & ad choices** (shown when UMP says it's required) |
| Data safety form | ⬜ | Answers in `store/data-safety.md` |
| Account deletion | ✅ N/A | No accounts or sign-in |
| Sensitive permissions | ✅ | None. Final APK permissions: `INTERNET`, `ACCESS_NETWORK_STATE`, `AD_ID` + Android Ad Services (`ACCESS_ADSERVICES_*`, from the ads SDK), `BILLING` (Play Billing), `WAKE_LOCK` (WorkManager). No location, contacts, camera or storage |
| Foreground services (Play declaration for apps targeting 34+) | ✅ N/A | The unused WorkManager foreground service and `FOREGROUND_SERVICE` permission are removed in the manifest |

## Payments and monetization ([Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738))

| Rule | Status | How |
|---|---|---|
| Prices come from Google Play, localized | ✅ | Buttons show Play's `priceString`; nothing hard-coded |
| Restore purchases for non-consumables | ✅ | Settings → **Restore purchases**; Remove ads is also re-checked at every start (and removed after a refund) |
| Pending payments handled | ✅ | "Payment pending" message; items delivered on a later start once Play confirms |
| Consumables delivered exactly once | ✅ | Hint packs are consumed after granting; unconsumed paid packs are delivered at the next start |
| Purchases acknowledged within 3 days (or Play refunds them) | ✅ | The plugin auto-acknowledges; Remove ads is also acknowledged on start if needed |
| No loot boxes / randomized paid items | ✅ | Fixed packs only |
| Create products in Play Console | ⬜ | `remove_ads` (one-time, non-consumable), `hints_10`, `hints_30` (one-time, consumable). Suggested prices in store/RELEASE.md |
| Merchant (payments) profile | ⬜ | Play Console → Setup → Payments profile |

## Families and audience ([Families policy](https://support.google.com/googleplay/android-developer/answer/9893335))

| Rule | Status | How |
|---|---|---|
| Not directed at children → Families policy does not apply | ⚠️ | Target audience 13+, set in App content; ad requests are tagged not child-directed. If you ever target under-13s, the ad setup and policy obligations change. |

## Store listing and content

| Item | Status | Where |
|---|---|---|
| Title (≤30), short (≤80), full (≤4000) in EN/PL/ES | ✅ | `store/listing.json` (lengths gated in check-release); no ranking claims, no misleading wording, ads and purchases disclosed |
| App icon 512×512 | ✅ | `store/art/play-icon-1024.png` (scale to 512 when uploading) |
| Feature graphic 1024×500 | ✅ | `store/art/feature-graphic.png` |
| Phone screenshots (2–8) | ⬜ | Take them on your phone from the release build (store/RELEASE.md step 6) |
| Content rating (IARC questionnaire) | ⬜ | Answers in `store/data-safety.md` |
| Category | ⬜ | Game → Word |
| Contact email on the listing | ⬜ | Play Console → Store settings |

## Account and launch process

| Requirement | Status | Notes |
|---|---|---|
| Developer account + identity verification | ⬜ | One-time $25 fee |
| **New personal accounts: closed test with 12+ testers opted in for 14 continuous days** before applying for production | ⬜ ⚠️ | Applies to personal accounts created after 13 Nov 2023 ([Google help](https://support.google.com/googleplay/android-developer/answer/14151465)). Plan two weeks for this. |
| AdMob account linked to the Play app, real ad unit IDs | ⬜ | AdMob ads only serve properly once the app is linked and approved |
| `app-ads.txt` on your developer website | ⬜ ⚠️ | Recommended by AdMob (protects revenue); needs a website listed on the Play listing |

## Not in the app

The daily **leaderboard** uses claude.ai's shared database, so it only works on the claude.ai page. The app hides it.
A Play version could use Google Play Games Services leaderboards later.
