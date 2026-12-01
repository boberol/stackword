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
