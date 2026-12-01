# Play Console → App content → Data safety: answers for Stackword

Based on what the app's code does plus Google's own disclosure for the Google Mobile Ads SDK
(https://developers.google.com/admob/android/privacy/play-data-disclosure). Re-check that page for the
SDK version you ship before submitting: Google updates it, and **you** are responsible for the answers.

## Overview questions

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** (through the Google Mobile Ads SDK) |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (the Mobile Ads SDK uses TLS) |
| Do you provide a way for users to request that their data is deleted? | **No**. The developer holds no user data, and there are no accounts; game progress lives only on the device. If Play requires a deletion route, point to uninstalling plus Google's ad-ID reset/delete in Android settings. |

## Data types (all collected **and shared** with Google by the Mobile Ads SDK, processed ephemerally: **No**, required: **No**, users can't turn individual types off except via consent/ad-ID settings)

| Category → type | Collected | Shared | Purposes |
|---|---|---|---|
| Location → **Approximate location** (derived from IP address) | Yes | Yes | Advertising or marketing · Analytics · Fraud prevention, security, and compliance |
| App activity → **Other user-generated content / App interactions** (ad taps, video views, app launch) | Yes | Yes | Advertising or marketing · Analytics · Fraud prevention, security, and compliance |
| App info and performance → **Crash logs**, **Diagnostics** | Yes | Yes | Analytics · Fraud prevention, security, and compliance |
| Device or other IDs → **Device or other IDs** (Advertising ID, app set ID) | Yes | Yes | Advertising or marketing · Analytics · Fraud prevention, security, and compliance |

Not collected: name, email, contacts, photos/videos, audio, files, calendar, SMS/call logs, precise location,
health, financial info (payment details stay inside Google Play), web browsing, messages.

Purchases: Google Play Billing processes payments on Google's side; the app only reads which items the user owns,
locally, and sends nothing to the developer. Google's guidance treats data handled by Google Play itself as Google's
processing, not your app's collection; confirm against the current Play Console help text when you fill in the form.

## Related declarations elsewhere in App content

| Section | Answer |
|---|---|
| Privacy policy | URL of `docs/privacy-policy.html` once published (e.g. GitHub Pages: `https://boberol.github.io/stackword/privacy-policy.html`) |
| Ads | **Yes, my app contains ads** |
| Advertising ID | **Yes**, used for **Advertising or marketing** and **Analytics** (the Mobile Ads SDK adds the `AD_ID` permission automatically) |
| App access | **All functionality is available without special access** (no login) |
| Target audience and content | Ages **13–15, 16–17, 18+**. Not designed for children. If you add under-13 age groups, Google's Families policy applies and the ad setup must change (child-directed ad requests, Families-certified settings). |
| Content rating (IARC questionnaire) | Category **Game** (puzzle). No violence, fear, sex, nudity, profanity, drugs, alcohol, tobacco, crude humor or gambling. **Users interact: No**. **Shares location: No**. **Digital purchases: Yes**. Ads: yes. Expect roughly PEGI 3 / ESRB Everyone. |
| News / Government / Financial / Health apps | No |
| Data deletion (account deletion) requirement | Not applicable: the app has no accounts. |
