# Jobsite

A phone-first punch list for job sites. Keep jobs, trade lists, and field notes on the device. There is no account and no server. The data lives in the browser, and you can export a JSON backup whenever you want a copy.

## Run it locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (port 43123). The same UI works on a phone-width window and on a desktop.

## Build a static site

```bash
npm run build
```

The site is written to `dist/`. Asset URLs are relative (`./assets/...`), and navigation uses hash routes (`/#/jobs/...`), so the folder can be hosted at a domain root or a project subpath without a server rewrite.

Preview the build:

```bash
npm run preview
```

### Base path

`VITE_BASE` controls Vite's `base`. The default is `./`.

```bash
VITE_BASE=./ npm run build          # any folder, including GitHub project pages
VITE_BASE=/jobsite/ npm run build   # absolute subpath, if you prefer one
```

`VITE_PAGES_SEGMENTS` is only for `dist/404.html`. That file sends an unknown path back to the site root and keeps the rest in the hash. Use `1` for `https://user.github.io/repo/` and `0` for a site that lives at the domain root.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds `dist` and deploys it on every push to `main`.

1. Open the repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Push to `main`. The **Deploy to GitHub Pages** action publishes the site.

A project site is served at `https://<user>.github.io/<repo>/`. A repository named `<user>.github.io` is served at `https://<user>.github.io/`. The workflow sets `VITE_PAGES_SEGMENTS` to `0` for those user and organization sites, and to `1` otherwise.

If a custom domain points at the site root, set `VITE_PAGES_SEGMENTS` to `0` in the workflow before building.

## Install on Android

1. Open the hosted site in Chrome.
2. Use the browser menu and choose **Install app** or **Add to Home screen**.

The first visit needs a network connection. After that, the installed app opens offline. Jobs stay in this browser until you export them or clear site data.

## Backup

Open the menu on the Jobs screen.

- **Export backup** downloads `jobsite-backup-YYYY-MM-DD.json`.
- **Import backup** replaces the jobs stored in this browser. Export first if you want to keep what is already there.

The file is plain JSON. It is the way to move jobs to another phone.
