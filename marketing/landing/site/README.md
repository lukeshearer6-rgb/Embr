# Embr landing page (embronline.co.uk)

DRAFT, not live. A static page: `index.html` plus `img/`. No build step and no JavaScript framework.

- Private preview: https://claude.ai/artifact/1VgonJBkpc6x3ftCA9kb4R
- Research behind it: `../mobbin-landing-research.md`
- Copy source: `../landing-copy-draft.md` (task M3)

`index.html` is written in the Artifact page format (no `<!doctype>`/`<html>` wrapper). Before deploying, wrap it: add `<!doctype html><html lang="en-GB"><head>` before it, with `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">`, and close `</body></html>` at the end.

Before it goes live (needs Luke's OK):
1. Luke approves the page and the domain deploy (Cloudflare Pages, embronline.co.uk).
2. The invite form either stays a preview or gets a real, approved place to send requests (UK GDPR and PECR check first, R6 section 7).
3. Swap the placeholder silhouettes in the app screens for real talent photos, with permission, or keep them and the "test accounts" caption.
4. Terms, Privacy and Contact links (docs/legal drafts, B9).

Restyled to the Atelier system on 2026-12-02 (DESIGN_RULES.md section 6). Screens were retaken from the local test server (`npm run local-server`) after the e2e suite, in the Atelier look, with grey silhouette placeholders in place of the test photos and two extra test talent given photos.
