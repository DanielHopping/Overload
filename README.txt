OVERLOAD LOCAL — v2.0
====================
A private, on-device gym log. No app account, backend, keys, subscription or workout-data sync.

QUICK START (computer)
Open Overload-Local-preview.html in a normal browser. It contains the entire app, and makes no API calls. Some browsers restrict storage for local HTML files; heed the storage warning. This is a preview, not a reliable way to install an iPhone Home Screen web app. Export a JSON backup if you enter real data in the preview.

INSTALL ON IPHONE (free, recommended: GitHub Pages)
The app needs an HTTPS address for reliable Home Screen installation and offline caching. GitHub Pages requires one free GitHub account if you do not already have one. No Supabase, Apple developer account, app login or other account is needed. If you already have a trusted HTTPS static website host, you can use that instead, with no new account. Prefer a dedicated origin, not a site shared with untrusted scripts.

1. Download Overload-Local.zip and extract it on a computer (or use Files on iPhone). The ZIP contains the app files at its root.
2. Go to https://github.com/new. Create a new PUBLIC repository called overload-local. GitHub Pages on the free plan supports public repositories. Never upload a personal backup or workout CSV to a public repository.
3. In the repository, choose Add file > Upload files. Upload all the extracted app files, including index.html, app.js, style.css, sw.js, manifest.webmanifest, icon-192.png and icon-512.png. Include .nojekyll if visible (not required for these filenames). Do not upload the ZIP itself. Commit to the main branch.
4. Open repository Settings > Pages. Under Build and deployment select Deploy from a branch, then main and / (root). Save. Wait until GitHub shows the published website address. Enable Enforce HTTPS if available. Verify the site opens over HTTPS.
5. On iPhone, open the published address in Safari, then tap Share > Add to Home Screen (enable Open as Web App if shown). Tap Add. Launch Overload from the Home Screen, while online, and reload/reopen once to allow caching. Use this installed app consistently; Safari and the Home Screen app may have separate storage.
6. Before relying on it, create a test routine, log a test workout, close and reopen the app, then enable Airplane Mode (ensure Wi-Fi is also off) and open it again. Confirm your routine and workout still appear. Delete the test workout and routine. If offline opening fails, reconnect, reopen the app and retry. Do not rely on offline mode until this test passes on your phone.
7. Optional: Settings > Request persistent storage. Availability and approval are controlled by the browser. A successful request reduces eviction risk but is not a backup.

EVERYDAY USE
Workouts: create a routine, add exercises and planned sets, then start. Type weight in pounds and reps after each set. Grey placeholders are previous logged values, not actual entered values. No checkboxes or timers. Add/remove sets and exercises as needed; finish to save. Partial sets must be completed or cleared before saving.
History: view 365-day attendance, monthly counts, and all saved sessions. Edit or log past sessions.
Progress: select an exercise and metric (heaviest weight, volume, total reps, maximum reps, estimated 1RM). Select a period. The 1RM is an estimate, not an instruction to lift that weight.
Settings: dark/light mode, backup export/restore, CSV export, and storage protection request.

PRIVACY AND BACKUPS
- Workout records and drafts are saved locally using browser storage. No analytics, advertising, external libraries or workout-data uploads. A Content Security Policy blocks application network connections. Only static app assets are downloaded/cached; the hosting provider can still see normal website requests such as IP address and access time. Hosting code is public on free GitHub Pages; your stored workouts are not part of that code.
- Local storage is not app-level encrypted or password protected. Use your phone passcode and keep control of your hosting account. Anyone able to access your unlocked app may see your data. Backups are plain JSON/CSV: protect them, and do not upload them to GitHub. If you wish to avoid cloud storage completely, choose On My iPhone in Files; keep a second copy on a computer or other trusted offline device to protect against losing your phone.
- Export full backup (JSON) regularly. It includes routines, custom exercises, history and the active draft, if any. Copy it off the phone periodically. CSV is for spreadsheets, not for restoring the app. Restore backup accepts the current JSON format or the previous version's saved-data JSON; it validates the format and asks before replacing existing data. Export a current backup before restoring.
- No cross-device sync. Browser storage can be removed by the OS, clearing website data, uninstalling the app, or moving to another address. Use backup/restore to migrate. When upgrading, keep the same HTTPS address and export your backup first. Old local guest data at the same origin can be read by this build; old signed-in cloud-account data is not automatically migrated. Export from the old version and restore if needed.
- Storage failure triggers a warning; a failed final workout save retains the draft. Export immediately if storage fails. This is not a guarantee against device loss, browser bugs, malicious hosting updates or every possible security flaw.

TESTING
Browser tests in a simulated storage environment passed routine creation, logging, placeholders, draft recovery, history, graph values, editing/backdating, theme, malicious-name escaping, malformed backup rejection, backup restoration, CSP outbound request blocking and storage failure recovery. Service-worker offline asset caching passed a simulated test. Live page navigation is blocked in the test environment, so actual HTTPS hosting, iOS installation and offline startup have not been verified on a physical iPhone. Follow step 6 before relying on the app.

Official instructions:
https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
https://support.apple.com/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios
