# Local Treats Ice Cream Website

A simple static website. Upload everything in this folder to any web host.

## Files

| File / folder | Purpose |
|---|---|
| `index.html` | Main website: menu, flavours, gallery, videos, subscription form |
| `go.html` | QR landing page (payment, website, subscribe) |
| `pay.html` | EFT banking details with copy buttons |
| `confirm.html` | Subscription confirmation page |
| `admin.html` | No-login content editor |
| `css/`, `js/` | Styles and scripts |
| `data/default-content.json` | All editable text, menu, prices, media and payment details |
| `emailjs-templates/` | Email HTML to paste into EmailJS |
| `*.jpg`, `*.mp4` | Photos, menu poster, videos and video posters (all in this main folder) |

## Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. Don't open the HTML files straight from disk; the site loads its content over HTTP.

## Admin editor

Open `admin.html`, edit the JSON, click **Validate JSON**, then **Download updated JSON**. Replace `data/default-content.json` on your host with the downloaded file.

## EmailJS subscription setup

Keys are in `js/config.js`. In EmailJS (template `template_d7kesdf`):

- To Email: `{{to_email}}`
- From Name: `{{business_name}}`
- Reply-To: `{{reply_to}}`
- Subject: `Thanks for subscribing to {{business_name}}`
- BCC: your business inbox (recommended)
- Paste `emailjs-templates/confirm-subscription.html` into the HTML editor.

Restrict the EmailJS allowed domains to your website. Unsubscribes are handled manually.
