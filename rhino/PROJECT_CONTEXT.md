# PROJECT CONTEXT: Kšírovka
> **Umístění souboru:** `rhino/PROJECT_CONTEXT.md`  
> **Typ projektu:** Hybrid (Web SPA + Fastify API + Expo mobil)  
> **Stav:** Produkční API+web na VPS běží (`45eb8b4`)  
> **Poslední aktualizace:** 2026-12-28 21:49

---

## 0. Pravidlo tohoto dokumentu
Tento soubor je **jediný zdroj pravdy** pro dlouhodobého AI agenta. Každá změna stavu, úkolu, chyby, deploye, prostředí, rozpočtu nebo architektury se zapisuje sem okamžitě. Související konfigurace a skripty k evidenci patří **výhradně do `rhino/`**.

---

## 1. Hlavní popis projektu
- **Cíl projektu:** Modernizovat web areálu [Kšírovka](https://ksirovka.cz) (golf, fotbalgolf, minigolf, Hopsálkov, Body studio) a propojit ho s mobilní scorecard appkou, aby denní / týdenní / měsíční / roční výsledky hráčů byly na webu i v telefonu.
- **Klíčové vlastnosti:**
  - Redesign webu `ksirovka.cz` 1:1 obsahově ze starého CMS, UI vícejazyčné.
  - API-first backend (obsah, kontakt, TV, admin, scorecard).
  - Mobilní **Kšírovka Scorecard** — **20 jamek, par 2** (všechny tři hry), 1–10 hráčů, formáty jednotlivci / dvojice / foursome / fourball. Pracovní kopie `ksirovka-app2`.
  - Sync dokončených kol: `POST /api/v1/scorecard/rounds` (idempotentní na `client_round_id`). Jamky 1–20, skóre 1–20 nebo `null` (přeskočení).
  - Layout hřiště: `GET /api/v1/scorecard/course` + tabulka `score_course_holes`. Admin `/admin/jamky` umí jamku vypnout (rekonstrukce) a od 2026-11-27 přidat nebo ubrat jamku (1–36, nová na konec, maže se poslední).
  - Klubové žebříčky: `GET /api/v1/scorecard/stats?period=day|week|month|year` — na webu `/vysledky`, v appce obrazovka Žebříčky.
  - Oficiální žebříčky berou kola se skóre **na všech právě otevřených jamkách** a `finishedEarly === false`. Přeskočení otevřené jamky ve hře = neoficiální. Stará 18jamková kola zůstanou v historii. Období v TZ Europe/Prague.
  - Produkce na VPS: jeden image (web dist + Fastify), Caddy, Postgres. Image staví CI, server jen stahuje.
- **Použitý tech stack:**
  - Frontend: React 19.2, TypeScript, Vite 8, Tailwind CSS 4, shadcn/Radix, TanStack Query 5, Zustand 5, Framer Motion 12, i18next, React Router 7. Workspace `@ksirovka/web` v `apps/web`.
  - Backend: Node.js, Fastify 5, TypeScript, Drizzle ORM 0.44, Zod. Workspace `@ksirovka/api` v `apps/api`.
  - Databáze & Storage: PostgreSQL 16. Lokálně `postgres:16-alpine` na **3840**. Redis/Valkey 8 na **3841** (lokálně; v API se zatím nepoužívá). Produkce: Postgres v compose na VPS, bez Redis.
  - Mobil: Expo SDK **54**, React Native 0.81.5, Expo Router 6, Zustand, AsyncStorage. Bundle ID `cz.ksirovka.scorecard`. i18n: vlastní typed messages (`src/i18n`) cs/sk/en/de/pl/vi, locale v persist store. Header v `Screen` je v layoutu pod safe area: vlevo Open-Meteo teplota + otevírací doba (K Lávce 705/8), vpravo glóbus jazyka. Google Play účet schválený 2026-09-23; `eas submit` pořád čeká na Service Account JSON.
  - Ostatní: Docker Compose (lokálně jen DB). Produkce: Caddy + image z GHCR. iOS přes EAS Build / EAS Submit. Android: package `cz.ksirovka.scorecard`; Play Developer účet zaplacený 2026-09-20, app/listing ještě ne.

### Repos / kopie (kritické)
| Cesta | Co to je |
| --- | --- |
| `/Users/martin.polak/Projects/ksirovka` | Web + API (tento dokument žije tady v `rhino/`) |
| `/Users/martin.polak/Projects/ksirovka-app2/ksirovka-app` | **Pracovní kopie mobilu** — odtud se staví a nahrává na App Store |
| `/Users/martin.polak/Projects/ksirovka-app/ksirovka-app` | Starší kopie mobilu, držet v synchronu jen pokud se používá |
| `/Users/martin.polak/Projects/ksirovka-app2` | Git root mobilu + nesouvisející `dochazkovy_system` — **nespouštět `npm start` z `app/`** |

Expo účet: `martinpolak` (`martin.polak.cz@gmail.com`). EAS projekt: `@martinpolak/ksirovka-scorecard`, ID `3e1b9028-9b2a-4fd7-b318-fb0bbaf8ff9b`.

---

## 2. Popis prostředí
### Testovací prostředí (Staging / Dev)
- **URL / IP:** `http://localhost:3800` (web), `http://127.0.0.1:3801` (API, `/health`), Postgres `localhost:3840`, Redis `localhost:3841`. Mobil v simulátoru: Metro localhost, API přes proxy `/api` → 3801.
- **Infrastruktura:** Docker Compose na notebooku (jen DB + Redis). Web a API jako `npm run dev`. Staging compose na VPS je připravený (`deploy/docker-compose.staging.yml`, port 8088, vlastní Postgres, služby `ksirovka-staging-*`) — **ještě nenasazený**.
- **Přístup / Konfigurace:**
  ```bash
  cd /Users/martin.polak/Projects/ksirovka
  npm install
  docker compose up -d
  cp .env.example .env
  npm run db:migrate
  npm run dev
  ```

### Produkční prostředí (Prod)
- **URL / IP:**
  - Nový stack (web + API + scorecard): `https://ksirovka.martinpolak.cz` na VPS **`62.83.17.63`** (Netcup).
  - Oficiální marketingový web: `https://ksirovka.cz` (WebSupport A `109.123.222.131`, statické SPA / FTP) — DNS se zatím **nepřepíná**.
  - Mobil v releasu volá `https://ksirovka.martinpolak.cz/api/v1` (není potřeba nový TestFlight build, jakmile API na téhle URL žije).
  - App Store Connect: Apple ID **6811373052**.
- **Infrastruktura:** Docker Compose v `/opt/ksirovka-deploy`: Caddy :80/:443, `ksirovka-api` (jeden image z GHCR), `ksirovka-postgres`. Image staví CI, tag = krátký git commit. Rollback = starší tag, bez buildu na serveru.
- **DNS (ověřeno 2026-09-25 12:44):**
  - `ksirovka.martinpolak.cz` **A = 62.83.17.63**. `/health` přes IPv4 = `e79e54e`.
  - **AAAA = `2a0a:4cc0:61:4215:c477:34ff:feb2:9147`**. Z VPS `/health` přes `-6` = `e79e54e`. Z notebooku IPv6 timeout (lokální síť, ne VPS).
- **SSH:** `$HOME/.ssh/netcup_ksirovka_ed25519` → `root@62.83.17.63` (Debian 13). Docker nainstalován `server-setup.sh`.
- **Git / CI:** https://github.com/martinpolakcz/ksirovka — běžící image `ghcr.io/martinpolakcz/ksirovka:45eb8b4`. CI https://github.com/martinpolakcz/ksirovka/actions/runs/52382143367. Commit, který po tomhle jen upraví tento soubor, se nenasazuje.
- **Běží:** Caddy + `ksirovka-api` + Postgres. `/health` A i z VPS IPv6 = `45eb8b4` (ověřeno 2026-12-28 21:49). Migrace `0015` přidává `social_network_settings` a `score_share_queue`. Záloha před deployem `ksirovka-20261228-204838.sql.gz` (21 tabulek, před migrací). Rollback = `3e5424f`. Staging se nenasazoval, na portu 8088 neběží. `SOCIAL_TOKEN_ENCRYPTION_KEY` je v `.env` na serveru, 64 hex znaků, v kontejneru taky. `/admin/social/settings` bez přihlášení vrací 401. Jamka 2 má plánek `null` — nahrát fotografii v `/admin/jamky`. Tip přes fotku se od 2026-10-24 v appce nekreslí.
- **Lokálně (2026-11-01 09:20):** Postgres a Redis znovu nahoře, API `npm run dev` na `:3801`, `/health` = `dev`. Při startu doběhl lokální cron a posunul `podium_since` (jen tři medaile na lokální tabuli). Web pořád na `:3800`.

Jediné místo s IP a doménami: `deploy/target.env`.

---

## 3. Postupy pro nasazování nové verze (Deployment Guide)
Migrace jen přidávají. Přejmenování sloupce = dva deploye. Rollback nevrací databázi.

### Nasazení na Testovací prostředí (Staging)
1. **Příprava & Build:** CI na `main` postaví image. Lokálně:
   ```bash
   cd /Users/martin.polak/Projects/ksirovka
   npm install && docker compose up -d && npm run build
   ```
2. **Migrations & Database:**
   ```bash
   npm run db:migrate
   ```
3. **Restart / Reload služby:**
   ```bash
   ./scripts/deploy.sh --staging
   curl -fsS http://62.83.17.63:8088/health
   ```

### Nasazení na Produkční prostředí (Production)
1. **Záloha:**
   ```bash
   ./scripts/backup.sh
   ```
2. **Deploy krok za krokem:**
   ```bash
   # 1) pubkey na VPS (Netcup console / ssh-copy-id)
   # 2) opravit AAAA u ksirovka.martinpolak.cz
   # 3) GitHub repo + první push na main → CI postaví image
   ./scripts/server-setup.sh
   # na serveru doplnit /opt/ksirovka-deploy/.env (PG_PASSWORD hex, ADMIN_*)
   # docker login ghcr.io na VPS
   ./scripts/deploy.sh          # aktuální commit, image už musí být v registru
   ./scripts/deploy.sh a1b2c3d  # konkrétní tag
   ./scripts/reload-and-deploy.sh
   # čistý main: restart Expo Go na LAN, push, počkat na CI, záloha, deploy, /health
   # --eas navíc spustí iOS + Android AAB + preview APK (zvedne číslo verze)
   # tlačítko v Dev Manageru u projektu Kšírovka: „Expo Go + nasadit“
   ```
3. **Healthcheck & Verification:**
   ```bash
   curl -fsS https://ksirovka.martinpolak.cz/health
   # očekáváno: {"status":"ok","commit":"<tag>"} — musí sedět s nasazeným tagem
   curl -fsS "https://ksirovka.martinpolak.cz/api/v1/scorecard/stats?period=day"
   dig +short A ksirovka.martinpolak.cz
   dig +short AAAA ksirovka.martinpolak.cz
   ssh -i ~/.ssh/netcup_ksirovka_ed25519 root@62.83.17.63 \
     'docker exec ksirovka-ksirovka-api-1 printenv APP_COMMIT ADMIN_PASSWORD | sed "s/./*/g"'
   ./scripts/versions.sh
   ./scripts/rollback.sh        # bez argumentu = o krok zpět
   ```

#### Reload `.env` na produkci (bez nového image)
Soubor je `/opt/ksirovka-deploy/.env`. Compose ho interpoluje **při vytvoření** kontejneru. `docker compose restart` nestačí.

```bash
ssh -i ~/.ssh/netcup_ksirovka_ed25519 root@62.83.17.63
cd /opt/ksirovka-deploy
# upravit .env (nano /opt/ksirovka-deploy/.env)
docker compose up -d --force-recreate ksirovka-api
# když se měnilo KSIROVKA_DOMAIN / CADDY_EMAIL:
# docker compose up -d --force-recreate caddy
docker exec ksirovka-ksirovka-api-1 printenv ADMIN_PASSWORD CORS_ORIGIN | sed 's/./*/g'
curl -fsS https://ksirovka.martinpolak.cz/health
```

Postgres **nerecreatuj** kvůli env — `POSTGRES_PASSWORD` platí jen při prvním startu volume. Do API se dostane jen to, co je ve `deploy/docker-compose.yml` u `environment:` (`PG_PASSWORD`, `ADMIN_*`, `CORS_ORIGIN`, `LEGACY_SITE_URL`).

#### iOS Scorecard (EAS → App Store Connect)
Aktuální hotový build: **1.0.0 (21)** `cabd99b5`. Ve frontě **1.0.0 (22)** `76efea50` + auto-submit `4919bf0e` (2026-10-24, plánek bez textového tipu). EAS image `sdk-54`. Rollback iOS = **1.0.0 (21)** `cabd99b5`.

#### Android Scorecard (EAS → Google Play)
Účet schválený 2026-09-23. Hotové AAB **1.0.0 (16)** `d392ea43` a preview APK `60cfbda0`. Ve frontě AAB **1.0.0 (17)** `ea0c84bb` (2026-10-24, plánek bez textového tipu). `eas submit` pořád bez Service Account JSON. V Console zůstává AAB **1.0.0 (7)** `8ef4aa05`. Playbook: `rhino/android-play-store.md`.

```bash
cd /Users/martin.polak/Projects/ksirovka-app2/ksirovka-app
# jen telefon (APK / internal):
npx eas-cli build --platform android --profile preview
# obchod (.aab):
npx eas-cli build --platform android --profile production
npx eas-cli submit --platform android --profile production
```

První Play submit = internal testing. Tester instaluje přes **opt-in odkaz + Obchod Play**, ne přes aplikaci Play Console. Production listing až po Data safety, content rating a privacy URL.

---

## 4. Přístupové údaje a hesla (Project Credentials Reference)
- ⚠️ **UPOZORNĚNÍ:** Jen názvy a vault. Žádná čistá hesla.
- **Správce hesel (Vault Link):** `op://RHINO/rhino-ksirovka-prod/` (viz `rhino` workspace `secrets-map.yaml`)
- **Klíčové proměnné:**
  - `DATABASE_URL` — `postgresql://ksirovka:HEX@ksirovka-postgres:5432/ksirovka` (heslo hex)
  - `PG_PASSWORD` — hex, povinné v `/opt/ksirovka-deploy/.env`
  - `ADMIN_PASSWORD` / `ADMIN_SESSION_SECRET` — TV admin
  - `CORS_ORIGIN` — `https://ksirovka.martinpolak.cz,https://ksirovka.cz,http://localhost:3800`
  - `APP_COMMIT` — razítko z image (CI)
  - `WEB_DIST` — `/app/web-dist` v kontejneru
  - Mobil: `EXPO_PUBLIC_API_URL` volitelné; prod fallback `https://ksirovka.martinpolak.cz/api/v1`
- **Účty (názvy, ne hesla):**
  - Expo: `martinpolak`
  - Apple ID: `martin.polak.cz@gmail.com`
  - GHCR: `ghcr.io/martinpolakcz/ksirovka`
  - VPS: `root@62.83.17.63` (Netcup)
  - Kontakt: `info@ksirovka.cz`

---

## 5. Finanční náklady a rozpočet
| Položka / Služba | Prostředí / Typ | Náklady (Kč nebo USD / měsíc) | Způsob platby | Poznámka |
| --- | --- | --- | --- | --- |
| Doména `ksirovka.cz` | Prod | [Doplnit] | WebSupport | Oficiální web areálu |
| Doména `martinpolak.cz` | Prod API/web | [Doplnit] | [Doplnit] | Subdoména `ksirovka.martinpolak.cz` |
| Hosting WebSupport | Prod marketing | [Doplnit] | WebSupport | Statika + PHP, bez Node |
| VPS Netcup | Prod API+web+DB | [Doplnit] | Netcup | `62.83.17.63` |
| Expo EAS | iOS/Android build | 0 (Free) / [ověřit kvóty] | Karta na expo.dev | |
| Apple Developer Program | Prod iOS | 99 USD / rok | Apple ID | |
| Google Play Developer | Prod Android | 25 USD jednorázově | Google účet | Účet schválený 2026-09-23; app + service account ještě chybí |
| **Celkem měsíčně** | | **[Suma — doplnit VPS + hosting]** | | |

---

## 6. Úkoly a stav projektu (To-Do List)

### 🔴 Vysoká priorita (Blockery / Blízké termíny)
- [x] **Pubkey na VPS** — SSH jako root funguje.
- [x] **AAAA** u `ksirovka.martinpolak.cz` = IPv6 VPS; `/health` přes IPv6 vrací `316718a`.
- [x] **GitHub + CI** — https://github.com/martinpolakcz/ksirovka, image `316718a`.
- [x] **`server-setup.sh` + první `deploy.sh`** — ověřeno zvenčí, commit sedí.
- [x] **Nasadit `9afc089`** — `/tv` mobil + mazání kol. `/health` A i AAAA = `9afc089`. Cron retence na prod vypnutý.
- [x] **Nasadit `e79e54e`** — 2026-09-25. Unikátní přezdívky (`score_profiles` + `POST /scorecard/profile`). `/health` IPv4 i z VPS IPv6 = `e79e54e`. Záloha `ksirovka-20260925-104312.sql.gz`. Rollback = `9afc089`.
- [x] **Nasadit `9b01dcf`** — 2026-09-25. `GET /scorecard/profile?email=` pro doplnění přezdívky. `/health` A i IPv6 z VPS = `9b01dcf`. Záloha `ksirovka-20260925-131651.sql.gz`. Rollback = `e79e54e`.
- [x] **Scorecard: 20 jamek, uložení, landscape, share karta** — 2026-10-17. Nasazeno API `c16b46e` (migrace `0005`, `/admin/jamky`, oficiál = otevřené jamky). Mobil app2: poslední jamka Alert Chceš uložit?, SCORECARD, landscape tabulka, skip, share PNG sheet. iOS **1.0.0 (15)** v App Store Connect. Android AAB **1.0.0 (10)** v EAS, Play submit bez service account.
- [ ] **Otestovat kolo v TestFlight 22** — plánek bez textového tipu (ten je na fotografii), par z `/admin/jamky`. Build ve frontě `76efea50`.
- [x] **Nasadit share kartu + plánky PNG** — 2026-10-18. API `4403a4c`. Migrace `0007`/`0008`.
- [x] **Admin jamky: par + tip nesaže plánek** — 2026-10-18. Nasazeno API `00654e3` (`/health` sedí). Záloha `ksirovka-20261018-094219.sql.gz`. Rollback = `4403a4c`. Zod `optionalText` už nemění vynechané pole na `null`. `/admin/jamky` má par 1–8 (default 2) a jedno Uložit (par+tip). TV: mřížka Právě dohráli + poslední selfie v panelu. Mobil commity `6c1916a` + bump `5183b17`. EAS iOS **1.0.0 (19)** + Android AAB 14. Jamku 2 je potřeba znovu nahrát (plánek zmizel starým bugem).
- [x] **TV reklamy z ksirovka.cz** — 2026-09-20. 15 záznamů v `tv_promos` lokálně i na prod (8 původních + 7 z hero/dlaždic). Image pořád `9afc089`, jen data. `npm run db:seed-tv` doplní chybějící.
- [ ] Import obsahu do produkční DB (`import:content`) — homepage z API je zatím prázdná.
- [x] **Mobil: název na ikoně Kšírovka** — 2026-09-20. `expo.name` + `CFBundleDisplayName` + Android `label` = Kšírovka. iOS 1.0.0 (7) v TestFlight (`9ccdda44` / submit `409d2554`). Android AAB `414162cf` + APK `926c8d8c`. Play submit pořád bez service account.
- [ ] App Store listing + Submit for Review (screenshoty, privacy). IPA 1.0.0 (19) jde do ASC.
- [x] **Nový iOS/Android EAS build** — 2026-09-20. iOS 1.0.0 (5) v TestFlight (internal beta). Android APK + AAB hotové. Play submit blokuje chybějící Google Service Account.
- [ ] **Android na Play** — AAB **1.0.0 (7)** je v knihovně Console (2026-09-25). Upozornění bez mapping souboru ignorovat. Listing / Data safety / privacy URL pořád chybí.

### 🟡 Střední priorita (Nové funkce / Refaktoring)
- [x] **Mobil: mezera tlačítek + i18n** — 2026-09-20 v `ksirovka-app2`. Mezera (`gap`) mezi Uložit profil / Odhlásit se i u stacked tlačítek na about/results/scorecard. Jazyky cs/sk/en/de/pl/vi, detekce zařízení + picker, persist `locale`.
- [x] **Mobil: jazyk vpravo nahoře** — 2026-09-23. Místo chipů malá ikona (glóbus + kód) na `Screen`, menu po klepnutí.
- [x] **Mobil: header pod status bar + počasí** — 2026-09-24 v `ksirovka-app2`. Jazyk už není `absolute top: 4` (překrýval signál/baterii). Vlevo chip: teplota Open-Meteo na Kšírovce + drobný text Otevřeno do / Otevře v. Bez počtu hráčů (0 by bylo prázdné). Žádný nový backend.
- [x] **Mobil: aktivní kolo na home** — 2026-09-25. Po návratu ze scorecard: Pokračovat + Nové kolo + Zrušit. Zrušit/nové se ptá Uložit (do historie) nebo Vyskočit (zahodit). `activeRound` se persistuje.
- [x] **Mobil: hráč 1 z profilu** — 2026-09-25. Nové kolo předvyplní přezdívku (nebo jméno) do hráče 1.
- [x] **Mobil: povinný profil + přezdívka** — 2026-09-25. Login má e-mail, jméno, přezdívku. Bez uloženého profilu redirect na `/login`, zpět z login nejde. Stále lokální profil, ne serverový účet.
- [x] **Mobil: zůstat přihlášený** — 2026-09-25. Profil je jen v persist store `ksirovka-scorecard`. Zápis do AsyncStorage začne až po hydrataci, ať start nepřepíše profil prázdným stavem. Starý klíč `ksirovka-saved-profile` se při prvním startu jednou přenese a smaže.
- [x] **Mobil: přezdívka podle e-mailu** — 2026-09-25. Po odhlášení e-mail zůstane. `GET /api/v1/scorecard/profile?email=` dotáhne jméno a přezdívku z `score_profiles`. Nový e-mail pole nevyplní. Na prod v `9b01dcf`.
- [x] **Mobil: Můj profil jako tlačítko** — 2026-09-25. Na home je stejný secondary styl jako Žebříčky a Historie, ne průhledný ghost text. 2026-09-29: pod tlačítkem je `spacing.md`, ať karta O Kšírovce neleží na tlačítku (iPhone).
- [x] **Unikátní přezdívka** — 2026-09-25. `POST /api/v1/scorecard/profile` + tabulka `score_profiles` (unique `nickname_normalized`). Stejný e-mail smí svou přezdívku měnit. Cizí přezdívka nebo jméno z cizího odeslaného kola = 409. Mobil bez on-line uložení nepustí. Migrace `0004`. Na prod v `e79e54e` (ověřeno: prázdný POST vrací 400 validation).
- [x] **Nové kolo: lepicí start** — 2026-09-25. Tlačítko Začít kolo je pořád dole, typ/formát/hráči se srolují.
- [x] **Scorecard: zápis + potvrzení jamky** — 2026-09-25. Skóre je hned nahoře, jamky jako tečky. Par je jen návrh; na pořadí a do kola se zapíše až **Potvrdit jamku**. Zrušit je text pod tlačítkem nad safe area, ne uříznuté.
- [x] **Plánky jamek ve hře** — 2026-10-17. API `3070e34` (migrace `0006`). 2026-10-18: upload PNG/JPEG na `/uploads/holes/…`. 2026-10-24: tip se v appce už nekreslí, je napsaný na fotografii. Par u jamky se mění v adminu. Detail: `rhino/hole-maps.md`.
- [x] **Scorecard: tři akce jako tlačítka** — 2026-10-18. Přeskočit / Ukončit / Zrušit pod Potvrdit jamku jsou orámovaná tlačítka (ikona + krátký popisek), ne zlatý text. Zrušit je červené.
- [x] **Share karta: copy + název souboru** — 2026-10-18. Věta „Nakopal jsem to sem…“ z karty pryč. Soubor `ksirovka_YYYY-MM-DD_jmeno.jpg` (Praha, bez diakritiky).
- [x] **Share karta na TV** — 2026-10-18. Overlay 11 s. Pódium má původní jméno/skóre/kola a fotku hráče (ne celou brand kartu místo #1). Právě dohráli = 6 minikaret s fotkou, nejstarší vlevo, nový zprava. `shareCardUrl` je relativní `/api/v1/…` (lokální proxy i prod stejný origin).
- [x] **TV overlay bez fotky = stejná karta** — 2026-10-18 na prod `c426816`. Android bez fotky nahrává kolo hned, share JPEG až po fotce ze hry. Dřív to na `/tv` spustilo bílý overlay (Nové kolo, obří jméno, létající míček). Teď je vždy tmavé `Právě dohráli` 11 s: s JPEG share kartou, bez ní HTML karta (logo, profilová fotka nebo iniciála, hra, skóre, vs par, Brno). Mobil se nemění — stačí web.
- [ ] **Liquid glass na chromu scorecard** — pin `LiveStandings` + akcí přes `expo-blur`, ať mřížka jamek jede pod lištou. Audit: `rhino/ui-liquid-glass.md`.
- [x] **Admin Strategie** — 2026-10-18 na prod `7eb23e6`. `/admin/strategie`: kdy hrají, mix her, vs par, kalendář, roster. Klik na den otevře pop-up (kdo, hra, vs par, poprvé, čas). Kampaně k oslovení, CSV/e-maily. API `GET /admin/marketing` (21 hráčů). iPhone/Android a locale až z appky 21.
- [x] **Hráč, fotky, kampaně v appce** — 2026-10-18 na prod `7eb23e6`. Pop-up hráče (tabulka + den) s historií kol. Migrace `0010`: `birth_year`, `photo` bytea, `notices_opt_in`, tabulky `score_notices` + `score_notice_targets`. Login v app2 má selfie, rok narození a souhlas. TV/`/vysledky` berou profilovou fotku (fallback iniciála); share karta = fotka ze hry do galerie a TV slotu `gallery`. Admin skládá Novinka / Horká událost / Stalo se, appka po startu `GET /scorecard/notices`. EAS iOS **1.0.0 (21)** + Android 16 ve frontě. Pravý Expo push až později.
- [x] **Kampaň: výběr hráčů v pop-upu** — 2026-10-18. Ve skladbě zprávy je **Vybrat hráče** (dialog se zaškrtávátky, hledáním, všichni/zobrazení) a **Vybrat všechny**. Doručení pořád jen e-mail + `notices_opt_in`.
- [x] **Kampaň: pop-up kdo to je** — 2026-10-18 na prod `1f1d713`. Klik na startovní lístek otevře seznam jmen (první návštěva, hra, vs par, e-mail). Z něj karta hráče nebo **Vzít do výběru kampaně**.
- [x] **Tee sheet / hodiny / mřížka: pop-up hráčů** — 2026-10-18 na prod `1f1d713`. Klik na den, hodinu nebo buňku Den×hodina otevře seznam kdo tam hraje (kola v slotu, hra, poslední návštěva).
- [x] **TV ticker: rychlost v adminu** — 2026-10-18 na prod `1f1d713`. `/admin` Reklamy má posuvník 8–120 s (default 36). Ukládá `ticker_seconds` do `tv_data_settings` (migrace `0011`). TV si to vezme z `GET /tv/board` do 10 s.
- [x] **Historie odeslaných kampaní** — 2026-10-18 na prod `1f1d713`. Ve Skladbě zprávy je seznam odeslaných (`GET /admin/notices`): druh, čas, titulek, odesláno/přečteno. Klik otevře pop-up s textem a příjemci, **Použít znovu** doplní skladbu.
- [x] **TV pódium bez mazání kol** — 2026-10-18 na prod `1f1d713`. Migrace `0012` `tv_data_settings.podium_since`. Cron/`Vyčistit pódium` jen posune cutoff; kola se nemažou. `/tv` medaile z `podiumLeaderboard`; 4–10 a Právě dohráli z celého období. `/admin/galerie` stáhne fotky (401 bez cookie). Noční pódium na prod vypnuté.
- [x] **Nahrát obrázek k reklamě** — 2026-10-18 na prod `e0ef76b`. Ve formuláři Nová reklama je **Nahrát PNG nebo JPEG** (max 2,5 MB). Ukládá se do `tv_promo_images` (migrace `0013`), veřejně `/uploads/promos/:id`. URL pole zůstává jako alternativa.
- [x] **Dětské skinny (vlastní vzhled)** — 2026-10-18 v app2, EAS 21. Můj profil (`/login`) má mřížku: Kšírovka (default), Liga, Modrý svět, Pouštní palác, Okruh, Ledová říše. Žádné licencované značky. `themeId` v persist store vedle `locale`. Chrom (Screen, Card, Button, scorecard) bere pack; share karta, TV, splash a logo zůstávají Kšírovka.
- [x] **Gramatika foursome** — 2026-10-18 v EAS 21. „Čtveřice sdílí jednu míčku“ pryč. Fotbalgolf: **jeden míč** / vlastní míč. Minigolf a adventure: **jeden míček** / vlastní míček. Stejný rozdíl v sk/en/de/pl/vi.
- [ ] Import obsahu do produkční DB (`import:content`) až poběží API.
- [ ] Staging na VPS (`./scripts/deploy.sh --staging`) s vlastními daty.
- [ ] Privacy policy stránka.
- [ ] Android listing v Play Console (screenshoty, Data safety) — AAB 7 už je nahraný.
- [ ] Sjednotit pracovní a starší kopii mobilu.

### 🟢 Nízká priorita / Návrhy (Backlog)
- [ ] Přepnout `ksirovka.cz` A/AAAA na VPS (až bude stack ověřený).
- [ ] Rezervační systém.
- [ ] CDN pro obrázky.
- [ ] EAS Workflows: build + TestFlight po pushi.

---

## 7. Otevřené body a diskuse (Open Points)
- [ ] **ADMIN_PASSWORD** je vygenerovaný hex v `/opt/ksirovka-deploy/.env` — 2026-09-20 ho uživatel hledal (není v UI ani v gitu). Pořád uložit do vaultu.
- [ ] **ksirovka.cz vs martinpolak.cz** — ostré API je na subdoméně (appka to tak má). Apex zůstává na WebSupport, dokud se nerozhodne o přepnutí.
- [ ] Apple login v EAS: dočasný `EXPO_APP_STORE_AUTH_SERVICE_KEY` (eas-cli#4392).
- [ ] Privacy / GDPR text — blokuje App Store i Google Play.
- [x] Google Play Developer účet — zaplaceno 2026-09-20 (uživatel). App + service account ještě chybí.
- [ ] **Liquid glass vs. overlay:** dnešní lišty obsah neoverlayují, jen mu berou výšku. Sklo má smysl až po pinu chromu (scorecard spodní lišta první). Karty na plochém gradientu zatím ne.
- [x] **Nové kolo: start je pod foldem** — 2026-09-25. Varianta A: lepicí **Začít kolo** dole, nastavení se sroluje nad ním.
- [x] **Plánky jamek (UX)** — 2026-10-17. Schváleno: plánek na aktuální jamce, ne mezikrok po uložení.
- [x] **Share copy** — 2026-10-18. Divná věta na kartě pryč; zůstává skóre, jméno, „Zahraj si na Kšírovce · Brno“.
- [x] **Commit + deploy share/TV + EAS 17** — 2026-10-18. API `4403a4c` na prod. Mobil `430a737` + bump `3dccd73`.
- [x] **Commit + deploy tip/par/TV zarovnání + EAS 19** — 2026-10-18. API `00654e3`. Mobil `6c1916a` + bump `5183b17`.
- [x] **TV pódium + 6 fotek** — 2026-10-18. `0bffac4` odkaz Výsledky v hlavičce (`/health` sedí). Záloha `ksirovka-20261018-113955.sql.gz`. Rollback = `bd5b67d`.
- [x] **Commit + deploy admin Strategie + 0010** — 2026-10-18. API `7eb23e6` na prod (`/health` A i IPv6 sedí). Záloha `ksirovka-20261018-141517.sql.gz`. Rollback = `0bffac4`. Mobil `62f777b` + bump `18705f4`. EAS iOS **1.0.0 (21)** `cabd99b5` + Android AAB 16 `d392ea43`. Telefony uvidí inbox až po TestFlight/Play.
- [x] **Commit + deploy pódium/galerie/ticker/kampaně** — 2026-10-18. API `1f1d713` na prod (`/health` A i IPv6 sedí). CI https://github.com/martinpolakcz/ksirovka/actions/runs/39139927510. Záloha `ksirovka-20261018-152037.sql.gz`. Rollback = `7eb23e6`. Staging se nenasazoval (pořád není živý); migrace 0011/0012 jen přidávají sloupce. Mobil/EAS beze změny.
- [x] **Commit + deploy kroužky/rohy/upload reklam** — 2026-10-18. API `e0ef76b` na prod (`/health` A i IPv6 sedí). CI https://github.com/martinpolakcz/ksirovka/actions/runs/39141974074. Záloha `ksirovka-20261018-154811.sql.gz`. Rollback = `1f1d713`. Migrace `0013` jen přidává tabulku. Mobil/EAS beze změny.
- [x] **Commit + deploy TV overlay bez fotky** — 2026-10-18. API `c426816` na prod (`/health` A i IPv6 sedí). CI https://github.com/martinpolakcz/ksirovka/actions/runs/39143025738. Záloha `ksirovka-20261018-160029.sql.gz` (21 tabulek). Rollback = `e0ef76b`. Žádná migrace. Mobil/EAS beze změny. Staging se nenasazoval.
- [x] **EAS bez tipu na plánku** — 2026-10-24. iOS **1.0.0 (22)** `76efea50` + submit `4919bf0e`. Android AAB **17** `ea0c84bb`. Web se nenasazoval. Mobilní změna ještě není v gitu.
- [x] **TV + počet jamek na prod** — 2026-11-27. API `de8adcf` (`/health` A i z VPS IPv6 sedí). CI https://github.com/martinpolakcz/ksirovka/actions/runs/46039053095. Záloha `ksirovka-20261127-170750.sql.gz` (21 tabulek). Rollback = `c426816`. Žádná migrace. Staging se nenasazoval (není živý). Pódium drží dnes a střídá hru. QR na `/app`. Vs par z paru jamek. Letošní rekord z dat. Počasí a zavíračka v hlavičce. Celoplošná reklama až po 4 min klidu. Pruh: zavřená jamka nebo novinka z adminu. `/admin/jamky` přidá jamku na konec nebo smaže poslední (1–36). Mobil/EAS beze změny.
- [x] **Veřejný kód profilu na prod** — 2026-12-09. API `b431c48` (`/health` A i z VPS IPv6 sedí). CI https://github.com/martinpolakcz/ksirovka/actions/runs/48414806926. Záloha `ksirovka-20261209-215859.sql.gz` (21 tabulek). Rollback = `de8adcf`. Migrace `0014` jen přidává `public_code` s výchozí hodnotou. Staging se nenasazoval (není živý). Neznámý kód vrací 404. iOS 23 a Android 18 jsou ve frontě EAS, ještě nejsou v obchodě.
- [x] **Volitelné selfie a novinky na prod** — 2026-12-10. API `a2d07f7`. `/health` A i z VPS IPv6 sedí. CI https://github.com/martinpolakcz/ksirovka/actions/runs/48432555330. Záloha `ksirovka-20261209-234118.sql.gz` (21 tabulek). Rollback = `b431c48`. Bez migrace, staging se nenasazoval. iOS **1.0.0 (24)** EAS `e4028d88` ve frontě, submit `f6669873`. Android AAB **19** EAS `62ab6e27`, bez Play (chybí Service Account).
- [x] **Sociální sítě na prod** — 2026-12-28. API `45eb8b4`. `/health` A i z VPS IPv6 sedí. CI https://github.com/martinpolakcz/ksirovka/actions/runs/52382143367. Záloha `ksirovka-20261228-204838.sql.gz` (21 tabulek před migrací). Rollback = `3e5424f`. Migrace `0015` jen přidává frontu a nastavení. Staging neběží. Admin `/admin/socialni-site`: fronta a konfigurace, token šifrovaný. iOS **1.0.0 (25)** EAS `b9bf4790`, submit `870ca1c9`. Android AAB **20** EAS `1922c549`, bez Play.

---

## 8. Seznam chyb (Issue Tracker)
### Otevřené chyby (Active Bugs)
| ID | Popis chyby | Závažnost | Prostředí | Krok k reprodukci |
| --- | --- | --- | --- | --- |
| BUG-04 | Statický FTP web nemá live `/vysledky` | Med | Prod (`ksirovka.cz`) | Otevřít `/vysledky` na ostrém hostingu bez API |

### Vyřešené chyby (Resolved Bugs Audit)
| ID | Popis chyby | Datum opravy | Způsob řešení / Commit |
| --- | --- | --- | --- |
| BUG-01 | `eas build` / Apple login: `iTunes service key is empty` | 2026-09-12 | `EXPO_APP_STORE_AUTH_SERVICE_KEY` + ASC API key |
| BUG-02 | EAS `npm ci` EUSAGE — závislosti mimo lockfile | 2026-09-12 | Závislosti odstraněny, build `f2c5af4a-…` prošel |
| BUG-03 | Produkční API pro scorecard neběželo | 2026-09-14 | VPS + CI image `316718a`; `/health` A i AAAA sedí |
| BUG-05 | AAAA mířila na WebSupport | 2026-09-14 | AAAA = `2a0a:4cc0:61:4215:c477:34ff:feb2:9147` |
| BUG-06 | `/tv` na mobilu rozbitý layout | 2026-09-20 | Responzivní sloupec do `lg`; image `9afc089` |
| BUG-07 | iframe `/tv` na martinpolak.cz freelancer | 2026-09-20 | Caddy: `/tv` bez X-Frame-Options, `frame-ancestors` jen martinpolak.cz. Image pořád `9afc089`. |
| BUG-08 | Jazyk v appce pod ikonami status baru | 2026-09-24 | Header row v layoutu pod SafeArea; `LanguagePicker` už není absolute. |
| BUG-09 | Uložení tipu v `/admin/jamky` smazalo plánek | 2026-10-18 | Zod `undefined → null`; `optionalText` vynechané pole nechá. Ověřeno lokálně: upload + Uložit tip, `Odstranit plánek` zůstalo. |
| BUG-10 | TV Právě dohráli: rozhozené sloupce, chybí selfie | 2026-10-18 | CSS grid. 12:21: celá #1 karta = share graphic (špatně). 12:33: pódium původní + fotka, 6 minikaret FIFO zprava. |
| BUG-11 | Tip jak zahrát chyběl u plánku v appce (náhled i fullscreen) | 2026-10-18 | `HolePlan` overlay + fullscreen box; refetch course při focus scorecard. Částečně i BUG-09 (tip byl smazaný). |
| BUG-12 | TV pódium: žlutý kruh u fotky + bílý kruh navíc, nesedí | 2026-10-18 | `TvFace` = zlatý okraj paddingem. Na prod v `e0ef76b`. |
| BUG-13 | TV overlay dohrané hry: rohy karty měly černé „uši“ | 2026-10-18 | `rounded-[8%/6.4%]` ořízne černé JPEG kouty. Na prod v `e0ef76b`. |

---

## 9. Monitoring a zdraví systému
- **Monitoring nástroje:** zatím žádné. Po nasazení: `./scripts/versions.sh`, `/health` zvenčí.
- **Důležité logy:**
  - Produkce: `ssh root@62.83.17.63 'cd /opt/ksirovka-deploy && docker compose logs -f ksirovka-api'`
  - Lokální API: stdout `npm run dev -w @ksirovka/api`
  - EAS: `https://expo.dev/accounts/martinpolak/projects/ksirovka-scorecard/builds`
- **Kritické metriky:**
  - `/health` → `{"status":"ok","commit":"<tag>"}` musí sedět s `IMAGE_TAG`.
  - Scorecard rate limit: 40 req / 15 min / IP.
  - Záloha: denní dump, ověření počtem `CREATE TABLE` (≥ 12), kopie mimo server (`~/ksirovka-backups`).
  - TestFlight 1.0.0 (5) internal beta (nahráno 2026-09-20); (3) pořád platné.

---

## 10. Architektura scorecard (stručně)
```
Mobil (Expo) --POST /api/v1/scorecard/rounds--> Fastify + Postgres (VPS)
     |     --POST .../rounds/:clientId/share-card--> score_round_share_cards (JPEG/PNG bytea)
     +--GET /api/v1/scorecard/stats                 +-- Web /vysledky + /tv (karta přes GET /share-cards/:id)
```
- Idempotence: unikátní `client_round_id`; duplicita vrací `{ success: true, duplicate: true }`.
- Login v appce je lokální profil (e-mail + jméno + přezdívka + rok narození + volitelné selfie + volný souhlas s novinkami v AsyncStorage), ne OIDC. Bez e-mailu/jména/přezdívky appka nepustí dál. Nové uložení vyžaduje rok 1920–2018. Selfie je doporučené, ne povinné. Odběr novinek je dobrovolný. Na API od `a2d07f7` (2026-12-10). V telefonu až iOS 24 a Android 19; build 23 to pořád vyžaduje. Přezdívka musí být unikátní; na žebříček jde přezdívka, na TV pódium profilová fotka (`GET /scorecard/profile-photos/:id`). Od 2026-12-09 má profil `public_code` (migrace `0014`, na prod `b431c48`): QR na Můj profil je `https://ksirovka.martinpolak.cz/hrac/{code}?n={přezdívka}`. `GET /scorecard/players/:code` vrací jen přezdívku a fotku. `GET /scorecard/players/check?nickname=` vrací jen `{ taken }`.
- Store build jde na HTTPS `https://ksirovka.martinpolak.cz/api/v1`.
- TV admin `/admin/kola`: jedno kolo lze schovat/smazat (nevhodné jméno). Noční cron ani ruční tlačítka **nemažou kola** — jen nastaví `podium_since`, takže na `/tv` se vyčistí **jen tři medaile**. Místa 4–10, Právě dohráli, `/vysledky` a strategie zůstanou. `/admin/jamky` vypíná jamky v rekonstrukci. Cron běží v procesu API jednou denně v `runHour` Europe/Prague. Výchozí vypnuto.
- `score_profiles.platform` (`ios`/`android`/`other`) a `locale` (`cs`/`sk`/…) se doplní z appky při `POST /scorecard/profile` a při odeslání kola. Migrace `0009`. `birth_year`, `photo`/`photo_mime`, `notices_opt_in` = migrace `0010`.
- Inbox kampaní: admin `POST /admin/notices` (kind `news`/`hot`/`happened`) jen na profily s e-mailem a `notices_opt_in`. `GET /admin/notices` je historie odeslaných (titulek, druh, čas, příjemci, přečteno) ve Skladbě zprávy. Ve skladbě na `/admin/strategie` je pop-up Koho oslovit (konkrétní / všichni). Appka `GET /scorecard/notices?email=` + `POST .../read`. Bez lock-screen push.
- Pars žijí v `score_course_holes` (default 2, admin 1–8). Počet jamek na hru je 1–36: `POST /admin/course/holes` přidá další s parem 2, `DELETE /admin/course/holes?gameType=` smaže poslední i její plánek. Stará kola se nemažou. Appka si layout stáhne; bez API padá na 20× par 2. Plánek = PNG/JPEG v `score_course_hole_images`, veřejně `/uploads/holes/{hra}/{n}`. PATCH jamky posílá jen změněná pole — vynechané `undefined` nesmí spadnout na `null` (mazalo by plánek).
- TV reklamy: tabulka `tv_promos`, admin `/admin` → reklamy, board `GET /api/v1/tv/board`. Rychlost lišty je `tv_data_settings.ticker_seconds` (8–120, default 36), posuvník na Reklamách. Obrázek jde nahrát jako PNG/JPEG (`POST /admin/promos/:id/image`) do `tv_promo_images`, veřejně `/uploads/promos/:id`; URL pole zůstává. Výchozí sada 15 kusů v `apps/api/src/data/tv-promos.ts` (hero + dlaždice ksirovka.cz). Na prod nahráno 2026-09-20 (15 řádků). Pravý sloupec `/tv` je celý reklama; QR je plovoucí lístek vpravo dole nad tickerem a vede na `/app` (TestFlight), ne na `/vysledky`. Celoplošná reklama jen když 4 minuty nikdo nedohral. Hlavička má teplotu z Open-Meteo a dnešní zavírací hodinu. Pruh nad pódiem: zavřená jamka, jinak nejnovější `hot`/`news` z posledních 14 dní.
- Share karta kola: tabulka `score_round_share_cards` (1:1 na kolo). Mobil po fotce ze hry POSTuje JPEG (max ~2,5 MB) — parta/jamka, ne obličej do žebříčku. Bez fotky se JPEG neposílá. `/tv` overlay je vždy tmavá karta „Právě dohráli“ (11 s): JPEG když je, jinak HTML dvojče s `winnerPhotoUrl` nebo iniciálou. „Pod par“ na té kartě je `winnerVsPar` ze součtu parů zahraných jamek, ne `jamky × 2`. Admin `/admin/galerie` je přehled všech fotek ze hry i selfie (`GET /admin/game-photos`, `GET /admin/profile-photos`) se stažením. `POST .../tv` založí `tv_promos.slot=gallery`. `/tv` pódium i místa 4–10 drží **dnes** a střídají jen hru (18 s). Týden a měsíc jsou menší řádek pod přepínačem her. Letošní rekord je nejlepší kolo roku, ne vymyšlená jména. Prázdné ráno s kávou jen když dnes není žádné kolo. GET share-card / profile-photo má `Cross-Origin-Resource-Policy: cross-origin`. Caddy `request_body max_size 5MB`.

---

## 11. Mobilní UI (liquid glass)
- Obal: `Screen` = `LinearGradient` z aktuálního skinu (default Kšírovka `#111f19 → #21382d`); horní řádek v toku pod safe area (počasí vlevo, jazyk vpravo), ne overlay. Skin se volí v Můj profil (`themeId`: `ksirovka` / `liga` / `modry-svet` / `poustni-palac` / `okruh` / `ledova-rise`). Packy v `src/theme/packs.ts`. Share JPEG a TV zůstávají klubové.
- `Card` = `rgba(38,68,53,0.85)` v toku, ne overlay.
- **Scorecard:** mřížka jamek zůstává nahoře. Prostředek je jeden skrol: plánek, nápověda, řádky hráčů (`flexShrink: 0`), potom průběžné pořadí. Pořadí je až za posledním hráčem, ať nepřekryje údery (2026-12-09, v buildu 23). Malé číslo u pořadí je od 2026-12-10 rozdíl proti paru započtených jamek (`+2`, `E`, `−1`), ne ztráta na vedoucího. Velké číslo zůstává součet úderů. Tahle značka je ve frontě iOS 24 a Android 19, ještě není v TestFlightu. Dole zůstávají přilepené Potvrdit jamku a tři akce (Přeskočit / Ukončit / Zrušit). Na šířku je fullscreen `GameScorecard`. Sdílení = JPEG karta `ksirovka_datum_hrac.jpg` + systémový share sheet; po uložení kola se composer otevře kvůli fotce ze hry (galerie/TV).
- Detail auditu: `rhino/ui-liquid-glass.md`.
- **Logo (2026-09-20):** motiv tyrkys + oranžový oblouk + tečka. `Logo.tsx` bere `assets/logo-mark.png`. Store ikony v 1.0.0 (5) / Android versionCode 2.
- **Náhled plánku (2026-12-10):** karta zůstává 148 px. Nad fotkou je „Plánek jamky“, fotka je celá (`contain`), pod ní „Klepni pro zvětšení“. Na celé obrazovce je nahoře tlačítko Zpět a číslo jamky. Tah doprava = další jamka, doleva = předchozí. Jamka bez fotky napíše, že plánek nemá. Je ve frontě iOS 24, ještě není v TestFlightu.
- **Ikony typu hry (2026-12-09):** na Novém kole emoji u Fotbalgolfu, minigolfu a adventure golfu z 28 na 18. Jen `ksirovka-app2`, ještě není v TestFlightu ani v gitu.
- **QR spoluhráči (2026-12-09):** API `b431c48` umí veřejný kód. Na Můj profil je QR. Na Novém kole první řádek je přihlášený hráč, ostatní se napíšou nebo naskenují. Vlastní a duplicitní QR se odmítne, cizí kód se nepřidá. Bez signálu se vezme přezdívka z kódu, se signálem aktuální ze serveru. Ruční shoda s profilem nabídne sken nebo přidat jen jako jméno. Poslední parta (kód + přezdívka, max 8) je jen v telefonu. Historie kola zůstává u hosta. iOS **1.0.0 (23)** EAS `c0de613c` je hotový a odeslaný (`950912de`). V TestFlightu 2026-12-09 23:38 ještě nebyl v seznamu (nejvýš 22 Ready to Submit, vnější skupina Ksírovka pořád na 11). Android AAB **18** `d1898816`. Nad tím je ve frontě iOS **1.0.0 (24)** EAS `e4028d88` (submit `f6669873`) a Android AAB **19** `62ab6e27`. Play submit pořád bez Service Account.
