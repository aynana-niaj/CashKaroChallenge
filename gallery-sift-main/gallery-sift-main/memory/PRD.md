# Sift – PRD

## Original problem statement
Android app "Sift" to gradually declutter the phone gallery: a small daily batch of randomly surfaced photos/GIFs/videos; Keep / Delete / For later; preview images & play videos; collections by use case (bills etc.) + library by source (camera, screenshots, downloads…) with reviewed/unreviewed filter; streak (consecutive days) that opens progress stats; calm, dark, lightweight, eco-friendly feel; short friendly copy. No AI features like "shortlist for me" yet (step 2).

## User choices
- Daily pile size: user picks 5 / 10 / 20
- Streak day = finishing that day's pile
- Delete → in-app bin, real delete later (Android shows one system confirm when emptying)
- Use-case collections: on-device ML (Google ML Kit text recognition + image labeling), plus simple rules as fallback
- Designs: user's Figma screenshot + token spec (reference only)

## Architecture (local-first, no backend used)
- Expo Router, SDK 58. State in `src/store/sift.tsx` (context, persisted via `@/src/utils/storage`).
- Media: `src/media/device.ts` (expo-media-library legacy API) in Android/iOS builds; `src/media/demo.ts` sample media in web preview & Expo Go.
- On-device sorting: `src/media/classify.ts` (@react-native-ml-kit/*) only in native builds; rules fallback.
- Screens: onboarding, (tabs)/index Today, (tabs)/library, review (swipe deck + glows + Later sheet + fullscreen), done, viewer, collection/[key], bin, settings. Streak sheet on Today.

## Implemented (2026-12-20)
- Onboarding (name, pile size, gallery permission with denied/blocked handling)
- Daily pile, swipe right keep / left delete, Later sheet (1 day/week/month/year + remember), undo, fullscreen preview, video playback
- Streak + stats sheet (sorted, kept, deleted, best streak, freed storage, 7-day row)
- Collections (Bills, Documents, People, Nature, Pets, Food, Videos), Albums by source, filters All/To review/Reviewed, search, "Sort N from here"
- Saved for later list, Bin (select, restore, delete for good), Settings

## Update (2026-12-21) – design polish & full-screen actions
- Tighter sizes/corners (40pt fields & buttons in 48pt touch areas, 8px tabs, 16px pile card, 2px review card, soft-shadow pile stack), secondary text #D5D5D5
- Swipe up = Later; Later swaps in a new unreviewed item so "x of N" counts only keeps/deletes
- Full-screen bar: Ask AI (placeholder), Search web (Google Lens via local native module `modules/sift-lens`, first-time consent; web fallback), Info panel + Open in gallery (Android build)

## Update (2026-12-22) – feedback round
- Streak pill 32px flush with 48px settings button; collection tiles without counts
- "Sort from here" continues today's pile (tops up from whole gallery if the collection is small; Later never shrinks the goal)
- After the daily goal: seamless free sorting shown as "Pile 2, 3…", toast per pile, "Well done!" every 50 extra, "extra mile" sheet on back
- Done screen: primary "Sort another pile" / "Continue sorting <collection>", secondary Back to home
- Bin: confirm sheet for Restore; centred empty state

## Update (2026-12-23) – polish round
- Keep/Delete icons visible when filled; equal-width Bin buttons; Restore confirm
- "All caught up" card when every item is reviewed, with next Later return hint
- Viewer toast with underlined Undo
- Settings: draft + Save button, For later dropdown sheet, bare name field; no scrollbars; dark Android status/nav bars

## Backlog
- P1: Similar-photo groups + "Shortlist for me" AI (step 2)
- P1: Real file sizes for freed storage
- P2: Reminder at a chosen time, home-screen widget, monthly recap share card
