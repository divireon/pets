# Pets: notes for Claude

Daily pet checklist. The owner checks things off in the app and keeps using it when there is no nanny. A nanny opens a private link (no sign-in) and checks things off; the owner gets a phone alert and has a calendar.
**Public repo: never commit the nanny's link, emails, names or other personal details.**

- `index.html` + `app.js`: the nanny's side. Key is the part after `#`. Unsent checks wait in localStorage `pets.box`. No manifest on purpose, so Add to Home Screen keeps the link.
- `calendar/`: the owner's side. Signs in with the Gym Log login (same Supabase project). Checks things off (no alert for own checks; past days can be filled in), calendar, alerts, reminder time, send, replace or turn off the link (`nanny_key` null = no access).
- `#try` on the nanny's page is the owner's preview (Settings, See her side), shown in a frame inside `calendar/` because the installed app can't leave its own folder. It must never save or send anything.
- `shared.js`: pets, items, server calls. `style.css`: both sides. `sw.js`: offline copy and alerts.
- `supabase/setup.sql`: tables `pets_*` (locked; reached only through the `pets_*` functions), alert trigger, `pets-remind` cron job. `supabase/functions/pets-push`: sends the alerts (JWT verification off, checks its own secret).
- Coco's food is every other day, counted from the last feeding: the day after one is a day off (`resting()` in shared.js, `private.pets_off` in setup.sql). It isn't counted, reminded or shown as missed.
- Item ids (`fish-food` and so on) are in shared.js and in setup.sql; keep them the same.
- To publish: bump `NAME` in `sw.js`, commit with the GitHub noreply identity, `git push origin main`. Phones update themselves.
- Only ever delete `pets-*` caches: other apps share the github.io address.
