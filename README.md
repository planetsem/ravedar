# RAVEDAR – raves near you

A simple Android app that shows which raves are on near you: **where, when, and all the info**,
filterable by genre. The app fetches the raves from the internet itself, with no server or account needed.

- **Nearby:** list of raves sorted by distance (or by date), radius 10 / 25 / 50 / 100 km or all of NL
- **Genre filter:** the whole app takes on the colour of the genre you pick
- **Rave page:** flyer & photos, date/time/doors, venue + address + directions, line-up, price, tickets, share
- **Map:** all raves on a map

## Where the raves come from

The app fetches them directly from:

1. **Ticketmaster**: official Discovery API, filtered to dance/electronic in the Netherlands.
   Needs a free key: sign up at [developer.ticketmaster.com](https://developer.ticketmaster.com) → *My Apps* → copy the **Consumer Key**.
2. **Club/organiser websites** (optional): add agenda pages to `src/config/sources.ts`.
   The app reads the schema.org Event data these sites publish for Google. Only add sites you have permission for.

Without a key the app shows made-up sample raves.

Not used: Instagram, Resident Advisor and Partyflock. They have no open API and their terms forbid scraping.

## Get the APK (built automatically on GitHub)

1. In this repo: **Settings → Secrets and variables → Actions → New repository secret**
   - `EXPO_PUBLIC_TICKETMASTER_KEY` = your Ticketmaster Consumer Key
   - `GOOGLE_MAPS_API_KEY` (optional) = real Google map; without it the app shows its own neon map
2. **Actions → Android APK → Run workflow** (also runs on every push to `main`).
3. When it's done (~15 min): **Releases → RAVEDAR.apk**, or always the newest:
   `https://github.com/planetsem/ravedar/releases/latest/download/RAVEDAR.apk`
4. Open it on your Android phone and allow "install unknown apps".

New builds install as an update over the old one (fixed test signing key in `android-signing/`).

## Run it on your computer

```bash
cp .env.example .env    # fill in your Ticketmaster key
npm install
npx expo start          # scan the QR code with Expo Go on Android
```

## Structure

```
src/app/(tabs)/index.tsx        Nearby: location, radius, genre, time, sort, list
src/app/(tabs)/map.tsx          Map
src/app/event/[id].tsx          Rave page
src/config/sources.ts           Ticketmaster key + website list
src/lib/sources/ticketmaster.ts Ticketmaster → rave
src/lib/sources/websites.ts     schema.org JSON-LD → rave
src/lib/location.ts             Your location + distance
src/lib/theme.ts                Colours per genre
```
