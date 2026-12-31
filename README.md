# Ehssan Elatfy: personal website

Plain HTML, CSS and JavaScript. Nothing to install, no database, no build step.

## What to edit

| To change | Edit |
|---|---|
| Services | `data/services.json` |
| Videos and seasons | `data/videos.json` |
| Any other text, in both languages (including the CV timeline) | `data/translations.json` |
| Form key, email, WhatsApp, LinkedIn, YouTube | `data/config.json` |
| CV file | replace `assets/Ehssan-Elatfy-CV.pdf` (same file name) |
| Photo | replace `assets/ehssan.webp` (portrait, 640 x 800) |

`index.html` also holds English copies of the text for search engines. The page replaces them with `translations.json`, so edit that file.

### Rules for JSON files
- Text goes inside straight double quotes: `"like this"`.
- Put a comma between items, but not after the last one.
- If the page shows "could not load", paste the file into https://jsonlint.com to find the mistake.

### Add a video (videos.json)
Each video is one line. When it is published, fill in its `youtube` ID and `date`:

```json
{"season": 1, "title_en": "What project controls does", "title_ar": "ماذا يفعل التحكم بالمشاريع", "youtube": "dQw4w9WgXcQ", "date": "2027-03-07"}
```

The ID is the 11 characters after `watch?v=` in the YouTube address. While it is empty, the video shows "Coming soon". A new video is one new line in the same format.

### Add, edit or remove a service (services.json)
Copy one whole block from `{` to `}`, give it a new `id` (no spaces) and change the `en` and `ar` text. To remove a service, delete its block. The contact form's list updates itself.

### Edit a text (translations.json)
Every line under `ui` holds both languages: `"hero.title": { "en": "...", "ar": "..." }`. The timeline, projects, skills and certifications are further down in the same file.

## See the site on your computer
Opening `index.html` by double-click does not work, because browsers block local data files. In a terminal in this folder run:

```
python -m http.server 8770
```

Then open http://localhost:8770

## Contact form (Web3Forms, 2 minutes)
1. Go to https://web3forms.com and enter the email address that should receive messages.
2. Open the email they send and copy the access key.
3. In `data/config.json`, replace `PLACEHOLDER` in `web3forms_access_key` with the key.
4. Send yourself a test message from the site. Check spam the first time.

The key is meant to be public: it can only send mail to your address. The free plan is listed at 250 messages a month.

For WhatsApp, use the full number with country code, digits only, such as `9665XXXXXXXX`.

## Go live (GitHub Pages, free, with HTTPS)
1. Create an account at https://github.com. Your username becomes part of the address.
2. Click **+**, then **New repository**. Name it `USERNAME.github.io` (your own username), choose **Public**, and create it.
3. Your address will be `https://USERNAME.github.io/`. In `index.html`, use find and replace to change every `https://elatfy92.github.io/` to it if it differs.
4. On the repository page choose **uploading an existing file**. Drag in everything *inside* this folder (`index.html`, `assets`, `css`, `data`, `js`, `README.md`), then **Commit changes**.
5. Open **Settings**, then **Pages**. Under **Branch** choose `main` and `/ (root)`, then **Save**.
6. Wait a few minutes, open your address, and send a test message through the form.

The repository is public, so never put private files in it.

GitHub Pages is not meant for running an online shop. If you later sell courses directly on the site, move it to Cloudflare Pages: the same files work there.

## Update the site later
On GitHub, open the file (for example `data/videos.json`), click the pencil, edit, then **Commit changes**. The site updates by itself in a minute or two. Refresh with Ctrl+F5 if you still see the old version.

## Connect your own domain later
1. Buy a domain from any registrar.
2. In the repository, open **Settings > Pages > Custom domain**, enter it (for example `www.yourdomain.com`) and save.
3. At the registrar, add these DNS records:
   - `CNAME`, name `www`, value `USERNAME.github.io`
   - four `A` records, name `@`, values `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
4. When the check passes, tick **Enforce HTTPS**. The certificate can take up to an hour, and DNS up to a day.
5. Change the address in `index.html` again (step 3 of "Go live").

Official guide: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site

## Before every publish
- No current employer, client or project named. No confidential data.
- The CV PDF follows the same rule.
