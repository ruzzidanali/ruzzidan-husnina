# Ruzzidan & Husnina: Jemputan Walimatulurus

Phone-only digital wedding invitation. One file (`index.html`), no build step.

## Files
- `index.html`: the invitation (scroll story, then Tarikh, Lokasi, RSVP, Hadiah, Ucapan)
- `music.mp3`: background music, starts when the guest taps Buka Jemputan
- `art/`: artwork, every file optional (missing ones fall back to a drawn version; .webp, .png or .jpg): `scene` (full garden scene), `house` (opening close-up, doorway open), `door-left`, `door-right`, `couple`, `logo`, `roses`, `petal`, `butterfly`. Prompts in `ART-PROMPTS.md`. Door files must be the same pixel size as `house`.
- `supabase.sql`: tables and security rules (run once in the Supabase SQL editor)
- `tests/logic.test.js`: `node tests/logic.test.js`
- `tests/e2e.py`: mocked browser test (needs Python Playwright)

## Publish
Push to `ruzzidanali/ruzzidan-husnina`, then either enable GitHub Pages (Settings, Pages, branch `main`, folder `/`) or import the repo in Vercel.

## Personal links
Add `?to=Name` to the link to show that name in the cover, for example `https://your-site/?to=Ahmad%20Ali`. Without it the cover says Tetamu Istimewa.

## Manage guests
- Read RSVPs (name, phone, attendance, number of guests): Supabase dashboard, Table Editor, `rsvps` (guests cannot read this table). Export as CSV to open in Excel.
- Hide a wish: Table Editor, `wishes`, set `approved` to `false`.
- The page only holds the public publishable key. Never put the `service_role` key in this repo.
