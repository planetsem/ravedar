# RAVEDAR – every rave in the Netherlands

Expo app (React Native) for **Android** (iOS-ready), with a Supabase backend.
Dark neon design, a feed with flyers, presale alerts, accounts with favourites, and a map.
The whole app takes on the colour of the type of rave you're looking at.

## 1. Try it right away (demo mode)

```bash
npm install
npx expo start
```
Scan the QR code with **Expo Go** on your phone. Without a `.env` the app runs on made-up sample raves.

> The map uses `react-native-maps` and presale alerts use `expo-notifications`. Both work in Expo Go.

## 2. Connect the backend (Supabase)

1. Create a project on supabase.com.
2. Run the files in `supabase/migrations/` in order (SQL editor or `supabase db push`).
3. Store two secrets in the **Vault** (SQL editor) so the cron jobs can call your functions:
   ```sql
   select vault.create_secret('https://<project>.supabase.co', 'project_url');
   select vault.create_secret('<service_role_key>', 'service_role_key');
   ```
4. Copy `.env.example` to `.env` and fill in your URL and anon key.

## 3. Where the raves come from

| Source | How | Status |
|---|---|---|
| **Organisers** | "+" / "Submit a rave" button in the app → `event_submissions` table. Approve with `select public.approve_submission('<id>');` | ready |
| **Ticketmaster** | Official Discovery API, filters dance/electronic in NL, incl. flyers, presales and prices. Free key at developer.ticketmaster.com | ready |
| **Club/organiser websites** | Reads the schema.org Event data (JSON-LD) that sites publish themselves for Google. Respects robots.txt. | ready |

Deploy the importers:
```bash
supabase secrets set TICKETMASTER_API_KEY=xxxx
supabase functions deploy import-ticketmaster --no-verify-jwt
supabase functions deploy import-websites --no-verify-jwt
```
They run automatically every 6 hours (pg_cron) and check that the service-role key is sent.

Add a website:
```sql
insert into public.sources (name, url, permission, notes)
values ('Club X', 'https://clubx.nl/agenda', true, 'Permission by email, 30-11-2026');
```
Only set `permission = true` if you have permission; that also allows you to show their flyers in the app.

**Not included:** Instagram scraping (against Meta's terms, gets blocked, and is a reason for store rejection), and Resident Advisor / Partyflock (no official API; their terms forbid scraping). Want that data? Ask for a partnership or a feed.

## Genre colours & photos

- The whole app follows the selected genre (filter on Discover, or your first followed genre in Profile): accent colours, background tint, buttons, tab bar. Colours per genre live in `src/lib/theme.ts` (`genreColors` + `tint`).
- A rave page always uses the colour of that rave.
- Photos: `image_url` (main flyer) + `images` (extra photos). Ticketmaster and websites fill them automatically; organisers can send links. The rave page shows the whole flyer; tap it for a full-screen viewer you can swipe through.
- Demo photos come from Unsplash (free licence). In production they're replaced by the flyers from the sources.

## 4. Structure

```
src/app/(tabs)/index.tsx      Discover: search, filters (when/genre/city), presales, feed
src/app/(tabs)/map.tsx        Map (native: react-native-maps, web/no key: stylised fallback)
src/app/(tabs)/favorites.tsx  Saved raves + "For you" based on followed genres
src/app/(tabs)/profile.tsx    Sign in/account, follow genres
src/app/event/[id].tsx        Rave page: flyer, photos, line-up, presale alert, tickets, share
src/app/submit.tsx            Form for organisers
src/lib/                      theme, data, Supabase, notifications, state
supabase/                     database + importers
```

## 5. Android APK (built automatically on GitHub)

Every push to `main` makes GitHub Actions (`.github/workflows/android-apk.yml`) build an APK.
- Download: **Releases** on GitHub → latest version → `RAVEDAR.apk`.
  Permanent link to the latest build: `https://github.com/planetsem/ravedar/releases/latest/download/RAVEDAR.apk`
- Start a build manually: **Actions** tab → *Android APK* → *Run workflow*.
- Optional secrets (Settings → Secrets and variables → Actions): `EXPO_PUBLIC_SUPABASE_URL`,
  `EXPO_PUBLIC_SUPABASE_ANON_KEY` (real data) and `GOOGLE_MAPS_API_KEY` (real Google map; without a key Android shows the built-in neon map).
- With a **private** repo, only you (signed in) can download the APK. To share the link with friends, make the repo public or share the file yourself.
- Builds are signed with a fixed test key (`android-signing/`), so each new APK installs as an update.

## 6. Google Play (later)

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest submit --platform android   # Google Play Console, $25 one-off
```
Package name: `nl.student4tech.ravedar` (change in `app.json`).
Before release: your own app icon and splash in `assets/`, a privacy policy URL (required by Google Play), and a Google Maps API key.
