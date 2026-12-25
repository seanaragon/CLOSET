# Jagiya's Closet 🎀

A soft coquette, **Flower Knows *Strawberry Rococo***-inspired animated wardrobe & outfit stylist built as an iOS Progressive Web App (PWA) for GitHub Pages.

## Features
- **3D Rococo Armoire Doors** — Tap the satin bow clasp on the cameo plaque to swing the doors open with golden sparkles.
- **Interactive Closet Zones**
  - **Hanging Rod** — Tops, jackets & dresses on velvet/gold hangers that gently sway when you swipe.
  - **Ribbon Drawers** — Pants, shorts & skirts tucked inside sliding pull-out drawers.
  - **Boutique Shoe Shelves** — Angled porcelain shelves for heels, sneakers & boots.
  - **Velvet Vanity Box** — Bags, hair bows & accessories.
- **Dual-Mode Gemini Flat-Lay Studio (Safe for Public GitHub!)**
  - **Free Upload (Default, \$0):** Tap **Copy Magic Prompt**, paste it + your photo in the regular Gemini app, save the winning flat-lay, and upload it here. Automatic on-device background removal trims & cuts it out cleanly for free.
  - **Built-In Gemini Studio (Optional):** Paste your own Google AI Studio API key once in **Settings** (stored *privately on her iPhone only*, never uploaded to GitHub) for 1-tap flat-lay generation and AI stylist notes.
- **Outfit Builder** — Switch between the *Clueless*-style **Mix & Match Rack** (with Lock, Shuffle & Smart Fill) and a freeform drag/resize/rotate **Moodboard Canvas**.
- **Personal Stylist** — Built-in free offline recommendation engine (color harmony, mood, weather & **"Style This Piece"**) plus optional Gemini Stylist boost.
- **Lookbook, OOTD Log & Backup** — Save outfits, log what you wore today, and export/import a `.json` backup anytime.
- **Automatic GitHub Update Pop-Up** — Whenever you push a new version, her phone shows a scalloped Strawberry Rococo update card with "What's New" notes without ever deleting her clothes.

---

## 1. Push to GitHub Pages
1. Create a new **public** GitHub repository (e.g., `jagiyas-closet`).
   - *Is her closet private?* Yes! Only the app code lives on GitHub. All clothes, photos, saved outfits, and any optional Gemini API key live privately on her iPhone.
2. Inside this folder, connect your GitHub remote and push:
   ```bash
   git remote add origin https://github.com/<your-username>/jagiyas-closet.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**:
   - **Source:** Deploy from a branch
   - **Branch:** `main` / `/ (root)`
   - Save! Your app will be live at `https://<your-username>.github.io/jagiyas-closet/`.

## 2. Install on iPhone
1. Open the GitHub Pages link in **Safari** on her iPhone.
2. Tap **Share → Add to Home Screen → Add**.
3. Open **Jagiya's Closet** from her Home Screen for full-screen app mode with the custom cameo icon!

## 3. Pushing Future Updates (Triggers the Pop-Up!)
Whenever you make changes and want her iPhone to show the **"A New Wardrobe Update Is Ready!"** pop-up:
1. Bump `APP_VERSION` in `src/main.js` (e.g., `1.0.0` → `1.1.0`).
2. Bump `CACHE` in `sw.js` (`jagiyas-closet-1.0.0` → `jagiyas-closet-1.1.0`).
3. Update `version.json` with the new `version`, `title`, and `notes`.
4. Commit and push to `main`. Next time she opens the app, the scalloped update card pops up automatically — tapping **Update Now** refreshes the app while keeping all her clothes safe!

## Local Preview
Serve this folder with any static HTTP server (ES modules require HTTP, not `file://`):
```bash
python -m http.server 4179
```
Then open `http://localhost:4179`.
