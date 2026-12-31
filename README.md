# LOVE. sharing setup

Files
- `index.html`: the website (replace your current one)
- `api/cards.mjs`: new serverless function that saves and returns celebrations

One-time setup in Vercel
1. Add both files to the root of your project (`api/` next to `index.html`).
2. In the Vercel dashboard, open your project, then Storage (or Marketplace), and add **Upstash Redis**. Connect it to this project for Production (and Preview if you use it).
3. Check Settings → Environment Variables shows `KV_REST_API_URL` and `KV_REST_API_TOKEN`
   (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` also work).
4. **Redeploy.** Environment variables only apply to new deployments.

Check it
- Visit `https://YOUR-DOMAIN/api/cards?id=00000000000000000000`.
  `{"error":"not_found"}` means it is working. `{"error":"not_configured"}` means the variables are missing.
- Create a celebration, copy the link and open it in a private window.

Good to know
- Anyone with a link can read that celebration. Links do not expire.
- Photos and voice notes are not stored; that needs file storage as well.
- If visitors are asked to log in to Vercel, you are sharing a protected preview URL. Use the production domain.
