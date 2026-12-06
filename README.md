# J & K

Jaisvi and Kayra's growth app.

- **TV app** (`tv.html`, and the Android app in `android-tv/` for the Airtel Xstream box): a profile for each girl, offline tasks first, then her shloka verse to hear and repeat, a memory game that sets its own level, meditation or chanting. All sound plays on the TV. It speaks English, locks itself at screens-off time, and counts its time toward the TV limit.
- **Grown-ups' app** (`index.html`, any phone or PC): tick offline tasks (that opens the TV app), add shlokas and record each verse, see progress, change the plan, and use the phone as the girls' **remote** (no sound or video on the phone; leaving the remote needs the parents' password).
- **Data**: the family's own Firebase project (Firestore + anonymous sign-in), protected by `firestore.rules`. Until `src/config.js` has the Firebase settings, the app keeps data only in the browser.

## Pieces

| Folder | What |
| --- | --- |
| `src/phone` | Grown-ups' app |
| `src/tv` | TV app (1280 x 720 stage, arrow-key navigation, phone remote) |
| `src/lib` | Plan rules (unlock, sleep, TV time), memory game, dates (India time), sounds, voice, recordings |
| `src/store` | Data actions; Firebase and browser-only backends |
| `android-tv` | Android TV app: full-screen web view, Android's English voice, Back key |
| `tests` | Logic tests (`npm test`) |

## Building

- `npm install`, `npm test`, `npm run build` (site in `dist/`), `npm run build:preview` (one-file preview).
- On every push to `main`, GitHub Actions builds the site and puts it on the `gh-pages` branch, which GitHub Pages serves at `https://gauravpadhi-90.github.io/JK-app/`. When `android-tv/` changes, it builds the TV app, puts it on the Releases page, and the site serves the newest one at `https://gauravpadhi-90.github.io/JK-app/tv.apk`.

## Installing on the TV box

1. On the Xstream box, install **Downloader by AFTVnews** from the Play Store.
2. Open it, type `gauravpadhi-90.github.io/JK-app/tv.apk`, and allow it to install apps when asked.
3. Open **J & K**. It shows a 6-number code; type it on a grown-up's phone under Settings › Link a TV or phone.

The TV app's signing key (`android-tv/app/release.keystore`) is kept here so every new build installs over the old one.
