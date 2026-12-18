# Kathaara India website

## Before going live
- Set your real WhatsApp number in `public/script.js` (`WHATSAPP`, first line of code). `919999999999` is a sample.
- Set a strong `ADMIN_PASSWORD` environment variable on your host (default is `kathaara-admin`).

## Run locally (Node 18+)
    npm install
    npm start
Open http://localhost:3000 (storefront), http://localhost:3000/admin (admin panel), and http://localhost:3000/health (health check).

## Deploy on Hostinger (Business or Cloud plan) from GitHub
1. In Hostinger **hPanel**: **Websites → Add Website → Node.js web app**.
2. Choose **Import from GitHub**, connect your GitHub account, and select `Tejas18031990/kathaara-site-v2` (branch `main`).
3. Configure build & runtime settings:
   - **Framework:** Express
   - **Node version:** Node 22 (or 18+)
   - **Entry file:** `server.js`
   - **Install command:** `npm install`
   - **Start command:** `npm start`
   - **Build command:** *(leave empty)*
4. Add Environment Variables in hPanel:
   - `ADMIN_PASSWORD` = `<your-chosen-strong-password>`
   - *(Do not hardcode `PORT`; Hostinger provides `PORT` automatically.)*
5. Click **Deploy**, then verify your domain, `/health`, and `/admin`.

## Manage products
- Open `/admin` and sign in with your `ADMIN_PASSWORD` to add, edit, or delete sarees and upload photos.
- Or edit `public/products.json` and `public/images/` in Git and redeploy.
