# Local Treats Ice Cream Website

A simple static website. Upload every file in this folder (there are no sub-folders) to any web host.

## Files

| File / folder | Purpose |
|---|---|
| `index.html` | Main website: menu, flavours, gallery, videos, subscription form |
| `go.html` | QR landing page (payment, website, subscribe) |
| `pay.html` | EFT banking details with copy buttons |
| `confirm.html` | Subscription confirmation page |
| `admin.html` | No-login content editor |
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

## Admin editor

Open `admin.html`, edit the JSON, click **Validate JSON**, then **Download updated JSON**. Replace `default-content.json` on your host with the downloaded file.

## EmailJS subscription setup

Keys are in `config.js`. In EmailJS (template `template_d7kesdf`):

- To Email: `{{to_email}}`
- From Name: `{{business_name}}`
- Reply-To: `{{reply_to}}`
- Subject: `Thanks for subscribing to {{business_name}}`
- BCC: your business inbox (recommended)
- Paste `emailjs-confirm-subscription.html` into the HTML editor.

Restrict the EmailJS allowed domains to your website. Unsubscribes are handled manually.
