# Stackword

A word-sorting puzzle game. Move letter tiles between glass tubes until every tube spells a hidden word from the level's theme. Words read from the bottom up, and a finished word locks its tube.

## Features

- Endless levels with a difficulty curve that climbs evenly from about 6 to 20 moves
- A daily puzzle with streaks, streak freezes and a shared leaderboard (fewest moves wins, resets at midnight)
- English, Polish and Spanish: menus and word lists
- Two rules: finished words lock in place (default) or clear away (easier)
- Light and dark themes, sound, vibration, hints and undo

## How it's built

The whole game is one file, `stackword.html`: HTML, CSS and plain JavaScript with no build step and no dependencies apart from two Google Fonts.

It is written as a Claude artifact page, so the file starts at `<title>` with no `<!doctype>`, `<html>` or `<head>` of its own; the artifact host adds those. The daily leaderboard uses the artifact's shared database (`window.claude.use("db")`) and only works when the page runs on claude.ai; everywhere else the game plays fully and the leaderboard shows a short notice instead.

Puzzles are generated in the browser from a seed, built backwards from the solved shelf so every level is solvable.

## Android app

The Android app wraps the same game with [Capacitor](https://capacitorjs.com) and adds ads and in-app purchases.

| Path | What it is |
|---|---|
| `scripts/build-web.mjs` | Builds `www/` from `stackword.html`: full document head, bundled fonts, monetization config |
| `src/native.js` | Ads (Google AdMob, Google's consent form) and purchases (Google Play Billing 9). Runs only in the app |
| `config/monetization.json` | AdMob IDs (used only by release builds; debug builds show Google test ads), product IDs, interstitial frequency |
| `android/` | The Android Studio project (target API 36) |
| `store/` | Play Store checklist, release steps, Data safety answers, listings (EN/PL/ES), icon and feature graphic |
| `docs/privacy-policy.html` | Privacy policy to publish (e.g. with GitHub Pages) |

```
npm install
npm run android:apk      # debug APK for testing on a phone
npm run check:release    # what's still missing for the Play Store
npm run android:bundle   # signed release bundle (.aab) for Google Play
```

Monetization: an optional rewarded ad gives a hint, hint packs (10 and 30) and a one-time **Remove ads** are Play in-app products, and an interstitial may show only between levels (never in levels 1–5, at most every 3 levels and 150 seconds). See `store/PLAY_STORE_CHECKLIST.md` and `store/RELEASE.md`.
