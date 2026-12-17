OVERLOAD LOCAL v2.1
====================
A private, on-device gym log. No app account, backend, keys, subscription or workout-data sync.

UPDATING AN EXISTING INSTALLATION
Keep your existing Home Screen app and address. In Settings, use Export full backup (JSON) and save the file outside the app. Close other windows of Overload. Open the app while online, close it and reopen it to load the new offline assets. Settings shows Overload Local 2.1 once updated. Do not uninstall the app or clear website data to update it.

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
Create a routine or start an empty workout. For strength sets, enter weight in pounds and reps. Use 0 lb for bodyweight. Grey values show previous entries and are never submitted automatically.

Tap Add note on an exercise, or tap its one-line note to edit it. Notes are saved with the draft. Finishing a workout with a logged set carries the note forward to the next workout with that exercise, even in a different routine. Clear the text and log the exercise to remove the reminder. History preserves earlier notes.

In Add exercise, choose Cardio or Static holds to find timed movements. To make a timed custom exercise, choose either group when creating it. For an existing custom movement, tap its type beside the note and choose Cardio or Static holds. This keeps its ID and earlier records.

Use the two halves of Time for minutes and seconds. You can enter just minutes, just seconds, or both. Seconds run from 00 to 59. Weight and reps are optional when time is entered. For a set without a time, enter both weight and reps. Empty sets are skipped.

History shows attendance, monthly counts, saved notes and individual sets. You can edit workouts or log past sessions.
Progress includes total time and longest set for timed exercises. Cardio defaults to total time and static holds to longest set once time has been logged. The original weight, volume, reps and estimated 1RM charts remain available. Missing values are excluded from calculations.
Settings includes appearance, storage protection, JSON backup and restore, and CSV export with time in seconds and notes.

PRIVACY AND BACKUPS
- Workout records and drafts are saved locally using browser storage. No analytics, advertising, external libraries or workout-data uploads. A Content Security Policy blocks application network connections. Only static app assets are downloaded/cached; the hosting provider can still see normal website requests such as IP address and access time. Hosting code is public on free GitHub Pages; your stored workouts are not part of that code.
- Local storage is not app-level encrypted or password protected. Use your phone passcode and keep control of your hosting account. Anyone able to access your unlocked app may see your data. Backups are plain JSON/CSV: protect them, and do not upload them to GitHub. If you wish to avoid cloud storage completely, choose On My iPhone in Files; keep a second copy on a computer or other trusted offline device to protect against losing your phone.
- Export full backup (JSON) regularly. It includes routines, custom exercises, history and the active draft, if any. Copy it off the phone periodically. CSV is for spreadsheets, not for restoring the app. Restore backup accepts the current JSON format or the previous version's saved-data JSON; it validates the format and asks before replacing existing data. Export a current backup before restoring.
- No cross-device sync. Browser storage can be removed by the OS, clearing website data, uninstalling the app, or moving to another address. Use backup/restore to migrate. When upgrading, keep the same HTTPS address and export your backup first. Old local guest data at the same origin can be read by this build; old signed-in cloud-account data is not automatically migrated. Export from the old version and restore if needed.
- Storage failure triggers a warning; a failed final workout save retains the draft. Export immediately if storage fails. This is not a guarantee against device loss, browser bugs, malicious hosting updates or every possible security flaw.

COMPATIBILITY
This release keeps the existing app address, local storage key and exercise IDs. It reads v2.0 backups and active drafts. Loading the app does not rewrite the workout database. Use v2.1 or newer when restoring workouts with times. If the app cannot read saved data, it pauses writes and offers to download the original stored copy for recovery.

Official instructions:
https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
https://support.apple.com/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios
