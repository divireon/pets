# Pets: notes for Claude

Daily pet checklist. The nanny opens a private link (no sign-in) and checks things off; the owner gets a phone alert and has a calendar.
**Public repo: never commit the nanny's link, emails, names or other personal details.**

- `index.html` + `app.js`: the nanny's side. Key is the part after `#`. Unsent checks wait in localStorage `pets.box`. No manifest on purpose, so Add to Home Screen keeps the link.
- `calendar/`: the owner's side. Signs in with the Gym Log login (same Supabase project). Calendar, alerts, reminder time, send or replace the link.
- `shared.js`: pets, items, server calls. `style.css`: both sides. `sw.js`: offline copy and alerts.
- `supabase/setup.sql`: tables `pets_*` (locked; reached only through the `pets_*` functions), alert trigger, `pets-remind` cron job. `supabase/functions/pets-push`: sends the alerts (JWT verification off, checks its own secret).
- Item ids (`fish-food` and so on) are in shared.js and in setup.sql; keep them the same.
- To publish: bump `NAME` in `sw.js`, commit with the GitHub noreply identity, `git push origin main`. Phones update themselves.
- Only ever delete `pets-*` caches: other apps share the github.io address.
