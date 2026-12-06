# Abin Abraham — portfolio

A late-90s monitor on a desk by a rainy window over Dubai at night, in Three.js, plus a plain "lo-fi" text version.

- `index.html`: entry. It picks the 3D room (WebGL 2) or the lo-fi page (`?reading=1`, or no WebGL). `?room=1` goes back to 3D.
- `js/content.js`: **all text, jobs, projects, skills and links**. Edit this file to update the site.
- `js/room.js`: the 3D scene (procedural geometry, canvas textures, rain-on-glass and CRT shaders, synthesized sound).
- `js/lofi.js`, `css/lofi.css`: the text version. `css/room.css`: HUD, cards, loading screen.

Run locally: `python3 -m http.server 8000`, then open http://localhost:8000 (ES modules need a server, not file://).

Deploy: push to the `abinabraham.github.io` repo. No build step.

In the room: click the monitor buttons, tapes (jobs), photo (about), poster (skills), notepad (contact), CV folder, lamp or remote.
Keys: 1–5 pages · 0/Esc home · Z zoom TV · L lamp · M sound · ↑↓ step through jobs/projects.

Online / contact: the desk phone rings twice, the handset lifts, and the TV (a modem on auto-answer) dials into **ABIN·NET BBS**, a menu of the links in `ONLINE`. On that screen: 1–6 or click a line to open it, ↑↓ + Enter, Q to hang up (NO CARRIER).
