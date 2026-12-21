# Sift – Design Polish, Smarter Pile & Full-Screen Actions

Sift is a calm, dark-mode Android app for decluttering a phone gallery a few photos a day.
This update tightens sizes and corners to match your spec, makes the daily pile count only real decisions, and adds actions to the full-screen view.

## Who it's for
People who want a lighter, tidier phone gallery without sorting everything at once.

## Core features and experience

### Sizes and corners
- **Text fields:** every text field uses 14 px text: name, search and settings. Each field looks 40 px tall but responds to taps across 48 px.
- **Bottom tabs (Today, Library):** the bar's content is 48 px tall. The bar and both tab pills get 8 px corners in place of today's pill shape.
- **Today's pile card:** 16 px corners. Its "Start / Continue" button looks 40 px tall and responds across 48 px.
- **Settings button:** the gear icon is 20 px, inside a 48 × 48 px tap area.
- **Pile preview on Today:** photos get corners of 8 px or less. The thick dark border is replaced by a soft shadow, so the photos look like a real stack of prints.
- **Collection and album thumbnails:** corners of 8 px or less.
- **Review card photo:** 2 px corners.
- **Delete, Later, Keep buttons:** they look 40 px tall and respond across 48 px.

### Review behaviour
- **Swipe to decide:** swipe left to delete, right to keep, up to save for later. The buttons do the same things.
- **Later icon:** a double up-arrow, matching the swipe-up gesture.
- **Later doesn't use up the pile:** a photo saved for later doesn't count as done. Another unreviewed photo joins the pile, so "x of 10" only counts keeps and deletes. If there's nothing left to add, the pile finishes with what it has.
- **Photo info pill:** source and date (for example "Camera · 12 Mar 2024") sit centred at the bottom of the card, in secondary grey (#D5D5D5).
- **Secondary text colour:** all secondary text (captions, hints, counts) changes from today's #A8A6A9 to #D5D5D5.

### Full-screen view (tap a photo)
A bar along the bottom has three actions:
- **Ask AI:** placeholder button that does nothing for now.
- **Search web:** opens Google Lens with this photo.
  - The first time, a short note says the photo will be sent to Google, with "Continue" and "Cancel".
  - If the Google app isn't installed, the Google Lens website opens in the browser instead.
- **Info:** opens a popup with the photo's details: file name, date and time, album or source, size, dimensions, length for videos, and type (photo, GIF or video). An **Open in gallery** button opens the item in the phone's own gallery app.

Tapping a photo, or the close button, still returns to the card.

## User flow
1. On Today, the pile card shows "x of 10" and a stack of photos with soft shadows.
2. Start reviewing: swipe or tap Delete / Later / Keep. Saving for later brings in a new photo, so the daily target stays the same.
3. Tap a photo to see it full screen. From there: Info for details and Open in gallery, Search web for Google Lens, or Ask AI (placeholder).
4. Finishing the daily target shows "Done for today" and adds a day to the streak.

## UI/UX feel
Same calm dark style, a little crisper. Squarer corners and smaller controls look closer to real photos and to your Figma. Soft shadows replace hard borders, and secondary text gets a little brighter.

## Implementation phases
1. **Phase 1 (now, MVP):** all 13 changes above: sizes, corners, the stack shadow, swipe up for later, the new Later counting, the centred info pill, the brighter secondary text, and the full-screen Ask AI / Search web / Info actions.
2. **Phase 2:** make Ask AI real (questions about the photo, "Shortlist for me" on similar photos).
3. **Phase 3:** extra full-screen actions such as share, set as wallpaper, and the similar-photos comparison view.

## Assumptions
- "Tab container height 48 px" means the bar's visible content. The phone's own gesture or navigation area still adds space below it, so the tabs are never covered.
- "Text fields 14 px" covers every text field; buttons and other labels keep their current sizes.
- Swipe up is the Later gesture. It uses the remembered Later choice if one is set, and otherwise opens the "Show this again in…" sheet.
- A Later item that replaces another in today's pile can come back in a later pile once its date arrives.
- In the web preview and Expo Go, sample photos are used:
  - Search web opens Google Lens by the photo's web link.
  - Open in gallery is hidden, because there is no phone gallery to open.
  - Real Lens, gallery opening and exact file details only work in the installed Android app.
- Settings changes the privacy line from "Your photos never leave your phone" to "Your photos stay on your phone unless you use Search web".
- File size in Info is exact where the phone reports it; otherwise it shows an estimate marked "about".
