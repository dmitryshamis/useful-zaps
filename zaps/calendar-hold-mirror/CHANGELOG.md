# Changelog

## 1.1.1 — 2026-12-18

- Fix: all-day events no longer fail. Zapier's Google Calendar trigger puts the bare date ("2026-12-18") in `dateTime` for all-day events, so they slipped past the all-day check and Google rejected the hold. A `dateTime` with no time part now counts as all-day and is skipped (as `skipAllDay` asks).
## 1.1.0 — 2026-12-15

- Guided setup: `SKILL.md` tells an AI assistant what to ask, look up, build and test, and the config values are `REPLACE_…` placeholders that say how to find each one.

## 1.0.0 — 2026-12-14

- First release.
