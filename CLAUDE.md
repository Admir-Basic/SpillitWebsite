# CLAUDE.md — spillit-web

Javna web stranica za Spillit: landing, uslovi, privatnost, brisanje naloga, podrška, `/j/[code]`, universal/app linkovi. Opšta pravila: `../CLAUDE.md`. Specifikacija: `../PLAN.md` §11 (stranice), §12 (dizajn), §14 (privatnost, prodavnice), §15 Faza 5.

## Stack
Next.js 16 (App Router, `cacheComponents`), TypeScript strict, Tailwind CSS v4 (CSS-first), next-intl 4 (`en` default, `bs`), lucide-react (ikonice). pnpm.

Next.js 16 ima breaking promjene (npr. `middleware.ts` → `proxy.ts`, `next/root-params`) — prije pisanja koda pogledaj `node_modules/next/dist/docs/` (vidi `AGENTS.md`).

## Struktura
- `src/app/[locale]/` — root layout (fontovi, tema, `metadataBase` iz `NEXT_PUBLIC_SITE_URL`, default OG/Twitter) i stranice:
  - `page.tsx` — landing: hero (naslov + `TryQuestion` — pravo pitanje na koje posjetilac glasa pa vidi rezultate), traka pitanja (`QuestionMarquee`), Kako to ide (3 kartice), načini igre (lista u kartici: naziv + primjer pitanja), paketi (kartice: emoji + naziv + podnaslov), FAQ u kartici, završna traka s logom i store dugmadima.
  - `terms/`, `privacy/` — `LegalDocument` (sadržaj + numerisane sekcije iz `Terms.sections` / `Privacy.sections`).
  - `delete-account/` — koraci u appu, šta se briše/zadržava, upozorenje o pretplati, web forma (`DeleteAccountForm`).
  - `support/` — "imaš app?" napomena, kontakt forma (`SupportForm`), FAQ.
  - `j/[code]/` — pozivnica: server fetch `GET /v1/public/invites/:code` unutar `<Suspense>`; stanja ok / nevažeća (404) / greška; "Otvori u Spillitu" (`spillit://j/<code>?r=`), kopiraj link, store dugmad (Google Play s `&referrer=invite%3D<code>`). `noindex`.
  - `q/[code]/` — gost u brzoj igri (PLAN §3.12): server dio samo čita `code` (u `<Suspense>`) i predaje ga klijentskoj `QuickGuest`; pregled → nadimak → igra u browseru (polling). `noindex`. Nije app link.
  - `opengraph-image.tsx` — OG slika po jeziku (`next/og`, boje iz `tokens.ts`, logo iz `icon.svg`).
- `src/app/sitemap.ts` (oba jezika + hreflang, bez `/j` i `/q`), `src/app/robots.ts` (disallow `/j/` i `/q/`, i s `/en`, `/bs` prefiksom), `src/app/icon.svg` (generiše `spillit-mobile` `pnpm brand`).
- `src/proxy.ts` — next-intl proxy (bivši middleware): dodaje `/en` ili `/bs` prefiks (čuva query, npr. `/j/<code>?r=` → `/en/j/<code>?r=`); preskače fajlove s tačkom (`/.well-known/*`, `/app-ads.txt`, `/sitemap.xml`, `/robots.txt`).
- `src/i18n/` — `routing.ts` (lokali), `request.ts` (poruke; locale iz `next/root-params`), `navigation.ts` (`Link`, `redirect`, `usePathname`… — koristi ove umjesto `next/link`).
- `messages/en.json`, `messages/bs.json` — svi tekstovi. Tipovi ključeva iz `en.json` (`src/global.d.ts`). Duži sadržaji su nizovi (pravne sekcije `{ title, body?, list?, outro? }`, FAQ `{ q, a }`, opcije načina igre, chat poruke u mockupu) i čitaju se s `t.raw(...)`.
- `src/components/` — header, footer, locale switcher, store dugmad (`playReferrer` prop), `content-page` (`ContentPage` / `ContentSection` / `ContentList`), `legal-document`, `faq` (nativni `<details>`), `try-question` (hero demo, klijentska), `reveal`, `question-marquee`, `theme-toggle`, `logo`, `copy-button`, `forms/` (`form-controls`, `support-form`, `delete-account-form`), `quick/` (gost u brzoj igri, sve klijentske: `quick-guest` — pregled + forma za nadimak, `quick-game` — polling, lobby, napredak, sažetak, završna stanja, `quick-question` — glasanje / čekanje / rezultati po tipu pitanja, `quick-ui` — avatar, tag, stilovi).
- `src/content/packs.ts` — 8 paketa za landing (slug, emoji, gradijent — trenutno se ne prikazuje, 18+) prepisanih iz `spillit-backend/content/packs/*.json`; nazivi/podnaslovi u `Home.packs.items`.
- `src/lib/` — `env.ts` (API URL, site URL, store URL-ovi), `seo.ts` (`pageMetadata()`: canonical, hreflang, OG + Twitter sa slikom; `publicPaths` za sitemap), `support-api.ts` (`POST /v1/public/support` iz browsera), `invite-api.ts` (pregled pozivnice, validacija koda / `r`), `quick-guest-api.ts` (gost u brzoj igri: tipovi prepisani iz `openapi.json`, anonimni nalog + tokeni u localStorage, `GET /v1/public/quick/:code`, `/v1/quick-guest/*`).
- `src/theme/tokens.ts` — dizajn tokeni (isti u mobile/dashboard), `src/theme/css.ts` iz njih pravi `--sp-*` CSS varijable; `globals.css` ih mapira u Tailwind (`bg-*`, `text-*`, `*-soft`, `*-text`, `highlight`, `border`, `primary-deep`, `on-dark`/`on-light`, `bar-1..7`).
- `public/.well-known/` — `apple-app-site-association` (servira se kao `application/json`, vidi `next.config.ts`) i `assetlinks.json`, oba samo za `/j/*` (`/q/*` namjerno nije app link — gosti igraju u browseru); `public/app-ads.txt`.

## Komande
- `pnpm dev` (port 3000), `pnpm build`, `pnpm start`
- `pnpm lint`, `pnpm typecheck` (`next typegen && tsc --noEmit`)

## Env (`.env.example`)
`NEXT_PUBLIC_API_URL` (API, :4000 lokalno), `NEXT_PUBLIC_SITE_URL` (kanonski URL, default `https://spillit.app`), `NEXT_PUBLIC_APP_STORE_URL`, `NEXT_PUBLIC_PLAY_STORE_URL` (prazno → "Uskoro"). `NEXT_PUBLIC_*` se ugrađuju pri buildu.

## Pravila
- **Izgled weba je miran, ali razigran** (prema sajtovima pravih društvenih aplikacija — BeReal, Partiful, Locket): tamni tekst i `bg-text` dugmad iz `src/lib/ui.ts`, puno praznog prostora, dijelovi u mirnim karticama (`rounded-card border border-border bg-surface`). Brend boje samo kao naglasci (violet u rezultatima demo pitanja, brojevi koraka, aktivni jezik); jedna istaknuta traka na kraju (`bg-band`: tinta u svijetloj, `primaryDeep` u tamnoj temi). Bez neonskog sjaja, gradijent kutija, "eyebrow" pilula i lažnih screenshotova.
- **Tema**: prati sistem (`prefers-color-scheme`) dok posjetilac ne izabere svijetlu/tamnu (`ThemeToggle` u headeru: Sistem → Tamna → Svijetla; localStorage `spillit-theme` → `data-theme` na `<html>` prije prvog iscrtavanja, `themeInitScript` u layoutu preko `next/script` `beforeInteractive`). Boje uvijek kroz tokene (rade u obje teme); `dark:` varijanta pokriva i sistemsku tamnu temu.
- **Animacije** (igra je u pitanju, ali sve staje uz `prefers-reduced-motion`): `Reveal` (pojavljivanje pri skrolu, `.reveal` u `globals.css`, sakriva samo kad postoji `<html data-js>`), `QuestionMarquee` (beskonačna traka pitanja, pauza na hover), demo pitanje lebdi (`animate-float`), trake rastu + konfete na glas, emoji paketa `animate-wiggle` na hover, kartice se blago podignu. Keyframes su u `@theme` bloku u `globals.css`.
- **Logo**: `Logo` (`src/components/logo.tsx`) koristi isti fajl kao favicon (`src/app/icon.svg`, generiše `pnpm brand` u spillit-mobile); `src/app/apple-icon.png` = `spillit-mobile/assets/images/icon.png` (kopirati ponovo kad se logo promijeni).
- Ako Turbopack posluži zastarjeli CSS (nove klase/keyframes se ne pojave), obrisati `.next` i restartovati dev server.
- Svaki tekst ide kroz `messages/*.json` (en + bs uvijek zajedno, isti ključevi i iste dužine nizova). Bez hardkodiranog teksta u JSX-u. Bosanski: ijekavica, prirodno, obraćanje sa "ti".
- Boje samo kroz Tailwind tokene; bez hex vrijednosti u komponentama (izuzeci: gradijenti paketa u `src/content/packs.ts` i OG slika koja čita `tokens.ts`). Limeta (`accent`) je samo ispuna — akcentni tekst/linkovi = `text-highlight`, obojeni tekst = `*-text`, obojene pozadine = `*-soft`. Tekst nikad direktno na gradijentu paketa. `rounded-card|input|pill`; `font-display`/`font-sans`. Promjena palete → `tokens.ts` (i u ostalim frontend repoima).
- Ikonice (lucide) samo kad nešto znače (stanje, radnja); emoji samo kao sadržaj (emoji paketa, opcije odgovora). Bez dekorativnih pločica s ikonama. Ništa s tekstom se ne rotira.
- Mobile-first: bez horizontalnog skrola na 360 px, vidljiv fokus (`:focus-visible` u `globals.css`), AA kontrast.
- Cache Components: podaci vezani za request (`params` dinamičkih segmenata, `searchParams`, `usePathname`, `cookies`, nekeširani `fetch`…) moraju biti unutar `<Suspense>` ili statički generisani (`generateStaticParams`).
- SEO: svaka javna stranica koristi `pageMetadata()` (eksplicitno navodi OG sliku jer `openGraph` podstranice zamjenjuje sliku iz roditeljskog segmenta). Nova javna stranica → dodati je u `publicPaths` (sitemap).
- Forme (klijentske komponente) zovu API direktno iz browsera (CORS dozvoljava origin weba): `{ category, email, subject?, text, userId?, locale, website }`; `website` je honeypot (van ekrana, `tabIndex=-1`, `aria-hidden`), šalje se šta god sadrži. Greške: 400 → validacija, 429 / `RATE_LIMITED` → "previše poruka", mreža → "nema veze"; uspjeh zamjenjuje formu.
- `/j/[code]` ne smije prikazivati lične podatke — samo naziv grupe i broj članova (iz API-ja). Linkovi koje app dijeli su bez locale prefiksa (`https://spillit.app/j/<code>?r=<ref>`, backend `INVITE_BASE_URL`), pa ih universal/app linkovi hvataju prije weba.
- **Gost u brzoj igri (`/q/[code]`)**: link koji domaćin dijeli je bez locale prefiksa (`https://spillit.app/q/<code>`), proxy dodaje `/en` ili `/bs`. Sve ide iz browsera (API CORS): pregled `GET /v1/public/quick/:code` → "Pridruži se" pravi anonimni nalog (`POST /v1/auth/anonymous`, `platform: WEB`, `installId` iz localStorage) → `POST /v1/quick-guest/:code/join` → polling `GET /v1/quick-guest/games/:id` na 2 s (pauza kad je tab skriven, odmah na fokus, backoff na greške, staje na FINISHED / CANCELLED / `removed` / 404). localStorage ključevi `spillit-guest-install`, `spillit-guest-auth` (tokeni), `spillit-guest-game:<CODE>` (`gameId` + nadimak → povratnik ulazi pravo u igru), `spillit-guest-nickname`; tokeni i nadimak nikad u URL-u. Refresh token se rotira i ponovna upotreba starog poništava sve tokene → refresh ide jedan po jedan (`pending` + Web Locks između tabova), a kad ne uspije (401) ponovo `auth/anonymous` s istim `installId` (isti nalog). Rezultati se prikazuju tek kad je pitanje `CLOSED` (nakon glasa: "Čekamo ostale"); anonimna pitanja nikad ne prikazuju glasače. Komponenta pitanja ima `key={question.id}` i stanje se ne mijenja kad poll vrati iste podatke (bez treperenja). Nepoznat tip pitanja → poruka "samo u aplikaciji", ne polomljen UI. Novi tip pitanja ili polje u backendu → ažurirati tipove u `quick-guest-api.ts` i `KNOWN_TYPES` u `quick-question.tsx`. Ne dodavati `/q` u AASA / assetlinks.
- Pravni tekstovi su nacrt (`Legal.draft`) s placeholderima `[Company name]` / `[Naziv firme]`, `[contact email]`, `[address]`, `[country]`, provajderi (`[Hosting provider]`, `[Crash reporting provider]`, `[Analytics provider]`, `[Email provider]`) i rokovi u uglastim zagradama — popuniti i dati pravniku prije objave.
- Prije objave: popuniti `TEAMID` i SHA-256 fingerprint u `.well-known` fajlovima, AdMob red u `app-ads.txt`, store URL-ove i `NEXT_PUBLIC_SITE_URL` u env; po želji dodati prave screenshotove aplikacije (jedan, smireno — ne mrežu telefona).
- Analitika bez kolačića (Plausible/Umami) — bez cookie bannera.
- Identitet mora biti originalan (ne kopirati askUs izgled/tekstove).
- Commit samo u ovom repou; ne praviti zajedničke pakete s drugim repoima.
