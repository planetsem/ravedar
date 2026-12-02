# RAVEDAR – raves near you

A simple Android app that shows which raves are on near you: **where, when, and all the info**,
filterable by genre. The app fetches the raves from the internet itself, with no server or account needed.

- **Nearby:** list of raves sorted by distance (or by date), radius 10 / 25 / 50 / 100 km or all of NL
- **Genre filter:** the whole app takes on the colour of the genre you pick
- **Rave page:** flyer & photos, date/time/doors, venue + address + directions, line-up, price, tickets, share
- **Map:** all raves on a map

## Where the raves come from

1. **The RAVEDAR feed** (main source, no key needed).
   A GitHub Action (**Actions → Scrape raves**) runs every 4 hours. It reads the agenda pages in
   `scraper/sources.json`, takes the schema.org Event data these sites publish for Google, looks up
   coordinates via OpenStreetMap, and publishes `raves.json` on the `data` branch. The app downloads that file.
   - Add or remove a site: edit `scraper/sources.json` (`danceOnly` for venues that also host concerts,
     `follow` when the agenda page links to separate event pages).
   - See what each site returned: open the latest **Scrape raves** run, or `sources` in
     [raves.json](https://github.com/planetsem/ravedar/blob/data/raves.json).
   - Only add sites that are fine with it; their flyers are shown in the app.
2. **Ticketmaster** (optional): official Discovery API, free key from
   [developer.ticketmaster.com](https://developer.ticketmaster.com) (a normal e-mail address works).

If the feed is empty the app shows made-up sample raves.

Not used: Instagram, Resident Advisor and Partyflock. They have no open API and their terms forbid scraping.

## Get the APK (built automatically on GitHub)

1. In this repo: **Settings → Secrets and variables → Actions → New repository secret**
   - `EXPO_PUBLIC_TICKETMASTER_KEY` (optional) = your Ticketmaster Consumer Key
   - `GOOGLE_MAPS_API_KEY` (optional) = real Google map; without it the app shows its own neon map
2. **Actions → Android APK → Run workflow** (also runs on every push to `main`).
3. When it's done (~15 min): **Releases → RAVEDAR.apk**, or always the newest:
   `https://github.com/planetsem/ravedar/releases/latest/download/RAVEDAR.apk`
4. Open it on your Android phone and allow "install unknown apps".

New builds install as an update over the old one (fixed test signing key in `android-signing/`).

## Run it on your computer

```bash
cp .env.example .env    # optional: Ticketmaster key
npm install
npx expo start          # scan the QR code with Expo Go on Android
```

## Structure

```
src/app/(tabs)/index.tsx        Nearby: location, radius, genre, time, sort, list
src/app/(tabs)/map.tsx          Map
src/app/event/[id].tsx          Rave page
src/config/sources.ts           Feed URL, Ticketmaster key, website list
scraper/                        Rave scraper (runs on GitHub Actions)
src/lib/sources/ticketmaster.ts Ticketmaster → rave
src/lib/sources/websites.ts     schema.org JSON-LD → rave
src/lib/location.ts             Your location + distance
src/lib/theme.ts                Colours per genre
```
