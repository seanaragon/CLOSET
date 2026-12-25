# Strawberry Abuya's Closet

A modern, minimalist, soft-coquette animated wardrobe & outfit stylist built as an iOS Progressive Web App (PWA) for GitHub Pages.

## Features
- **Minimalist Modern Double Closet Doors** — Solid matte alabaster-blush architectural double doors with sleek recessed Shaker panels, brushed champagne bar handles, and smooth 3D swing-open animation.
- **Swipeable 4-Page Layout** — Swipe smoothly left & right between **Closet**, **Outfits**, **Stylist**, and **Looks**, synced with a sliding glass indicator inside the floating 4-tab pill + separated circular **`+`** button.
- **Interactive Closet Zones**
  - **Hanging Rod** — Tops, jackets & dresses on slim brushed-gold hangers that sway as you swipe, with a `Rack / Grid` toggle.
  - **Drawers** — Clean pull-out drawers for pants, shorts & skirts.
  - **Shoes & Vanity** — Airy 2-column displays for footwear, bags & accessories.
  - **Laundry Toggle** — Mark items *In Laundry* to dim them and skip them in Stylist suggestions, with a 1-tap *Mark all clean* bar.
- **Dual-Mode Gemini Flat-Lay Studio (Safe for Public GitHub!)**
  - **Free Upload (Default, \$0):** Copy the flat-lay prompt, generate in your regular Gemini app, upload single or **multiple photos (Batch Upload)**, and get automatic on-device background cutout.
  - **Built-In Gemini Studio (Optional):** Paste your own Google AI Studio key once in **Settings** (saved *only on your iPhone*, never uploaded to GitHub) for 1-tap generation and AI stylist notes.
- **Outfit Builder & Shareable Cards** — Swipeable Mix rows + drag/resize/rotate Canvas mode, plus 1-tap **Share Card** (`1080×1350` PNG) on Outfits and saved Looks.
- **Personal Stylist + Live Weather** — Built-in offline recommendation engine + optional **Live Weather** auto-match (free Open-Meteo, no API key).
- **Lookbook, OOTD Log, Backup & Auto-Update Pop-Up** — Private IndexedDB storage on device with `.json` backup/restore and automatic GitHub update pop-ups.

---

## 1. Push to GitHub Pages
1. Create a new **public** GitHub repository (e.g., `abuyas-closet`).
   - Only the app code lives on GitHub. All clothes, photos, saved outfits, and any optional Gemini API key live privately on the phone.
2. Connect your remote and push:
   ```bash
   git remote add origin https://github.com/<your-username>/abuyas-closet.git
   git push -u origin main
   ```
3. In GitHub → **Settings → Pages**:
   - **Source:** Deploy from a branch
   - **Branch:** `main` / `/ (root)`
   - Live at `https://<your-username>.github.io/abuyas-closet/`.

## 2. Install on iPhone
1. Open the GitHub Pages link in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.

## 3. Pushing Future Updates (Triggers the Pop-Up!)
1. Bump `APP_VERSION` in `src/main.js` (e.g., `1.5.0` → `1.6.0`).
2. Bump `CACHE` in `sw.js` (`abuyas-closet-1.5.0` → `abuyas-closet-1.6.0`).
3. Update `version.json` with the new `version`, `title`, and `notes`.
4. Commit and push to `main`.

## Local Preview
```bash
python -m http.server 4179
```
Then open `http://localhost:4179`.
