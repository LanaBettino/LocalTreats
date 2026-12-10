# Local Treats Ice Cream Website

A simple static website. Upload every file in this folder to Vercel (via GitHub). Keep the `api` folder as a folder.

## Files

| File / folder | Purpose |
|---|---|
| `index.html` | Main website: menu, flavours, gallery, videos, subscription form |
| `go.html` | QR landing page (payment, website, subscribe) |
| `pay.html` | EFT banking details with copy buttons |
| `confirm.html` | Subscription confirmation page |
| `admin.html` | Admin page (password to save) |
| `api/content.js`, `package.json` | Small Vercel function that saves and serves the content |
| `styles.css`, `admin.css` | Styles |
| `*.js` | Scripts (`config.js` holds the EmailJS keys) |
| `default-content.json` | All editable text, menu, prices, media and payment details |
| `emailjs-*.html` | Email HTML to paste into EmailJS (not used by the site itself) |
| `*.jpg`, `*.mp4` | Photos, menu poster, videos and video posters (all in this main folder) |

## Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. Don't open the HTML files straight from disk; the site loads its content over HTTP.

## Admin page (one-click save)

Open `/admin.html`, change the fields, type the admin password and press **Save changes**. The website updates straight away. The saved content lives in Vercel Blob storage; `default-content.json` is only the starting copy.

### One-time Vercel setup

1. Vercel dashboard → your project → **Storage** → **Create** → **Blob** → connect it to the project (this adds `BLOB_READ_WRITE_TOKEN` automatically).
2. Project → **Settings → Environment Variables** → add `ADMIN_PASSWORD` with the password you want.
3. **Deployments** → redeploy the latest deployment.

The `api/` folder and `package.json` must be uploaded too (keep `content.js` inside the `api` folder).

## EmailJS subscription setup

Keys are in `config.js`. In EmailJS (template `template_d7kesdf`):

- To Email: `{{to_email}}`
- From Name: `{{business_name}}`
- Reply-To: `{{reply_to}}`
- Subject: `Thanks for subscribing to {{business_name}}`
- BCC: your business inbox (recommended)
- Paste `emailjs-confirm-subscription.html` into the HTML editor.

Restrict the EmailJS allowed domains to your website. Unsubscribes are handled manually.
