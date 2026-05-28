# Deploying Your Portfolio to GitHub Pages

Your site is a single `index.html` — no build step, no framework. That's exactly what GitHub Pages wants.

## Files you have
- `index.html` — the whole portfolio (Three.js 3D hero loads from CDN)
- `Abin_Abraham_Resume.pdf` — wired to the "Resume ↓" and "Download CV" buttons

## Option A — User site (recommended): abinabraham.github.io
This serves at the root URL `https://abinabraham.github.io`.

1. Create (or open) a repo named **exactly** `abinabraham.github.io`.
2. Add both files to the repo root:
   ```
   git clone https://github.com/abinabraham/abinabraham.github.io.git
   cd abinabraham.github.io
   # copy index.html and Abin_Abraham_Resume.pdf into this folder
   git add index.html Abin_Abraham_Resume.pdf
   git commit -m "Add portfolio"
   git push origin main
   ```
3. Wait ~1 minute. Visit **https://abinabraham.github.io** — done.

## Option B — Project site: github.io/portfolio
If you want it under an existing repo instead:
1. Put `index.html` + the PDF in the repo root (or a `/docs` folder).
2. Repo → **Settings → Pages** → Source: `main` branch, `/ (root)` (or `/docs`).
3. Save. Your URL will be `https://abinabraham.github.io/<repo-name>/`.

## After it's live
- **Custom domain?** Settings → Pages → add your domain, and create a `CNAME` file.
- **Update content:** everything is editable directly in `index.html` — text lives in the HTML, no rebuild needed.
- **Swap the resume:** replace `Abin_Abraham_Resume.pdf` with the same filename (or change the two `href` values in the nav and hero).

## Notes
- Three.js is loaded from `cdnjs.cloudflare.com` — needs internet (fine for a live site).
- The 3D hero auto-disables for visitors who have "reduce motion" on, falling back to a clean gradient.
- Fully responsive; the nav collapses to a slide-in menu on mobile.
