# Annual Music Top Website

## Project purpose

This is a personal annual music website for Dan.

Every year since 2016, Dan has created a ranked list of his favorite albums released that year and a Spotify playlist containing his favorite songs of the year.

The website replaces the collection of RateYourMusic and Spotify links that was previously shared manually with friends over WhatsApp.

This is a personal project intended primarily for friends. It should feel polished, distinctive and carefully designed, but not commercial or corporate.

The site should feel like a personal annual music magazine / record collection / year-end editorial publication.

---

# Product principles

## The music is the design

Album artwork, ranking, typography and whitespace should dominate the visual experience.

The interface itself should remain restrained.

Avoid making the site look like:

- a SaaS product
- an admin dashboard
- a generic component-library demo
- a music database
- a RateYourMusic clone

Avoid unnecessary:

- cards
- boxes
- badges
- pills
- shadows
- gradients
- oversized buttons
- glassmorphism
- decorative UI chrome

The album artwork itself should generally function as the visual card.

---

# Primary user experience

The most important user journey is:

WhatsApp → tap link → view current year's list on a phone.

Therefore:

**Mobile quality is a first-class requirement, not an afterthought.**

The site must also look excellent on desktop and should become more editorial and expansive as screen space increases.

Always consider at least:

- ~375px mobile
- ~430px mobile
- tablet
- desktop
- wide desktop

Do not simply shrink desktop layouts onto mobile.

The header (`SiteHeader`) is always a single row. From `md`: wordmark, section links,
BR / EN. Below `md`: wordmark, BR / EN and a discreet menu toggle; the section links (Stats,
Late Discoveries, and Archive from `sm`) open beneath the bar as a short list that pushes
the page down. The menu closes on a link, on any navigation, on Escape and on a tap outside
the header. Never let the phone header wrap onto a second row; it must fit at 320px in both
languages. Touch targets in the header are at least 44px (the toggle) or get an invisible
44px area (BR / EN), and menu links are 48px tall.

---

# Technology

Use:

- SvelteKit
- Svelte 5
- TypeScript
- Tailwind CSS 4
- daisyUI 5
- @lucide/svelte for normal interface icons
- Simple Icons or appropriate SVGs for branded icons
- @sveltejs/adapter-static

Use the existing package manager configured in the project.

Do not introduce another front-end framework or component library.

---

# daisyUI

daisyUI is available as infrastructure and for useful primitives.

It must NOT determine the visual identity of the website.

Do not construct the site primarily from generic daisyUI:

- cards
- badges
- buttons
- panels
- shadows

Custom editorial compositions using semantic HTML, Tailwind and targeted CSS are preferred.

It should not be visually obvious that the website uses daisyUI.

---

# Dependencies

Keep dependencies minimal.

Do not add libraries simply because they make something marginally easier.

Unless there is a strong technical reason, do not add:

- Chart.js
- D3
- GSAP
- animation frameworks
- another UI/component library
- global state-management libraries
- a full i18n framework
- databases
- CMS systems
- backend frameworks

Prefer native Svelte, CSS and browser functionality.

If you believe a new dependency is genuinely justified, explain why before adding it.

---

# Architecture

This is fundamentally a static, data-driven publication.

Do not introduce server infrastructure without a concrete need.

Year pages should be prerenderable and compatible with `@sveltejs/adapter-static`.

There must be ONE reusable year-page implementation.

Do not create manually duplicated pages for every year.

Adding a new year should primarily mean adding new yearly data and assets.

Conceptually, yearly data should resemble:

- year
- yearly accent/theme
- Portuguese introduction
- English introduction
- number of albums rated
- rating distribution
- RateYourMusic yearly-list URL
- Spotify playlist URL
- ranked albums

Each album contains approximately:

- rank
- artist
- album
- artwork
- primary genres
- Spotify URL
- Apple Music URL
- RateYourMusic URL

Keep TypeScript types explicit and reusable.

---

# Special editions

Standalone publications outside the yearly rankings (for example `/2022-2026`, a
five-year playlist retrospective) are entries in `src/lib/data/specialEditions.ts`: slug,
year range, accent, bilingual copy, cover path and playlist URL. The `[edition=edition]`
route, the archive's "Special editions" block, the metadata and the callout on the
edition's final year page all derive from that list. `npm run generate:social` renders
each edition's cover (`static/special/{slug}.jpg`) and its share cards. A special edition
has no ranking, statistics or winner treatment.

---

# Late Discoveries

"The lists are frozen in time. The discoveries never stop."

Late Discoveries (pt-BR: Descobertas Tardias) are amazing albums from an already published
year that Dan only discovered after publishing that year's list. They are a permanent
feature, kept apart from the rankings.

## Editorial rules

- **Every late discovery is an album Dan rated 5.0 on RateYourMusic** ("Amazing" /
  "Incríveis"). This is a permanent editorial rule, not a default: the rating is implied
  (`LATE_DISCOVERY_RATING` in `src/lib/utils/lateDiscoveries.ts`), never stored per record
  and never asked for. An album Dan rated lower is not a late discovery: the add script
  refuses it through `--rating`, and validation rejects a record whose `rating` is anything
  but 5.
- A rating, never a rank. A published ranking, its bonus albums and its original
  statistics are never changed by a late discovery. A late discovery has no rank, never
  receives a retrospective ranking position, never shows a ranking numeral and never joins
  the Top N. Like a ranked row, its row shows no rating either (no stars, no "5.0"): the
  introductions say it once. The year page's introduction names the year ("Amazing albums
  from 2025 that I only discovered after publishing my original list.", `lateYearIntro`);
  `/late-discoveries` says "All are rated 5.0 on RYM (Amazing)." (`lateExplainer`).
- It is filed under its **original release year**, which must be a published edition, and
  appears in that year's "Late discoveries" section (below the original selections, above
  the playlist) and on `/late-discoveries`. Both read the same record.
- An album the site already features (ranked, bonus, or an earlier discovery) cannot be
  added again. The tooling refuses it.
- The year of discovery and Dan's comment are optional. **Never invent either.** Record a
  discovery year only when Dan states one. A comment is only ever Dan's own remark; it is
  stored in both languages, so translate his words faithfully into the other language, add
  nothing, and show him the translation in the report.
- `addedOn` is the date the album was added to the site. The default order everywhere is
  most recently added first.
- Genres are RateYourMusic primary genres, untranslated. Never substitute Apple Music,
  Spotify or MusicBrainz genres; when the RYM genres cannot be confirmed, leave them out.
- Playlists are untouched: no separate playlist, no Spotify automation.

## Data and code

- One source: `src/lib/data/lateDiscoveries.json` (`LateDiscoveryRecord` in
  `src/lib/types/lateDiscovery.ts`), read through `src/lib/data/lateDiscoveries.ts`. The
  rules (ordering, duplicate detection, validation) are in `src/lib/utils/lateDiscoveries.ts`.
- Covers live with the year's other artwork: `static/artwork/{releaseYear}/{slug}.webp`.
  They are referenced only from the JSON, so they are not orphans.
- **Streaming links:** the record itself is the manual layer, the equivalent of
  `src/lib/data/years/manual/{year}.ts`. Nothing generated sits beneath it and no script
  rewrites it (`import:rym` and `enrich:artwork` never read it; `add:late-discovery` only
  appends new records), so a hand-edited `spotifyUrl`, `appleMusicUrl` or `bandcampUrl`
  always wins and survives every later run. Links resolve like a ranked album's: exact
  link › search fallback; `null` hides a service. Without an RYM page the artwork links to
  an RYM search. `npm run check:overrides -- late` reports every discovery's links (exact,
  search fallback or hidden, and malformed URLs); `-- {year}` reports the year's ranked
  albums and then its discoveries. `npm test` rejects malformed URLs too.
- The year section, the header link to `/late-discoveries` and the statistics switches
  appear with the first discovery and disappear with the last. Below `md` the header link
  is in the menu (see Primary user experience).
- Statistics: `getAcrossYearsStatistics(years, lateDiscoveries)` and
  `getYearStatistics(year, count)` count each discovery once, under its release year:
  - as **one more album rated 5.0**: albums rated (`ratedAlbumCount` = stated total +
    discoveries), the 5.0 and 4.0+ counts, their shares and the distribution's 5.0 bucket
    (`withLateDiscoveries`; a year without a 5.0 bucket gets one). The denominator is the
    stated total plus the discoveries counted, never the bucket sum;
  - in the **collection**: repeat artists (appearances and years, never Top 5 placements)
    and genre frequencies, over ranked + late albums;
  - **never** in listening or ranking: the stated totals (`totalAlbumsRated`, per year and
    overall), albums rated by year, the busiest year, the comparison with the previous
    year, Top N, Top 5 counts and winners always come from the original lists. Bonus albums
    stay outside the statistics. The site has no country or average-rating statistic.
- **Section switches:** each statistics section that discoveries can change has its own
  "Include late discoveries" switch (`LateSwitch`, rendered by `Section` through
  `bind:includeLate` and `lateApplies`) beside its heading, affecting only that section.
  Defaults depend on the page (`LATE_DISCOVERIES_COUNTED_BY_DEFAULT`): **on** on `/stats`,
  which describes the collection as it stands now, and **off** on a year page, which is the
  year's historical snapshot. Every page opens with its defaults. It appears only when counting changes what the section shows: on `/stats`
  the big picture, great-or-better by year, Amazing by year, the rating profile and genres
  while there is a discovery, and repeat appearances only when one of the twelve artists
  shown has a discovery; on a year page, only for a year with discoveries. Albums rated
  by year, winners and the Collection section have no switch. With a switch on, a
  `LateNote` under the figures says what is counted and names the original total
  ("Original lists: 1,276 albums rated."; on a year page "Original list: 96 albums rated
  (-15 vs. 2017)."), so no figure reads as if the album was discovered or rated in its
  release year. The Collection section explains the rule and keeps the original list and
  the additions apart per release year ("2018 Top 20 + 1"), never a merged yearly total.
- The `/late-discoveries` share cards name no album and no count, so adding a discovery
  does not require `npm run generate:social`.

## Adding late discoveries

Dan adds them with plain requests, for example "Add these Late Discoveries: 2018 — Artist
— Album. Discovered in 2026." or "Add Album by Artist to Late Discoveries." For each album:

1. **Research:** `npm run lookup:album -- "<artist>" "<album>"` (read-only). It reports
   whether the album is already on the site, the original release year (MusicBrainz first
   release), the RYM page, the Apple Music album page confirmed against the page itself, a
   1200px cover URL and any Spotify/Bandcamp links. Pass `--rym <url>` with the RYM page
   Dan gave, and `--spotify <url>` or `--apple <url>` to verify a link. A service's title
   may carry a suffix ("Cobalt Core (Original Soundtrack)"): the lookup accepts it and
   says so, and the report names the edition, so a deluxe, live or remixed release is not
   taken for the album. MusicBrainz is often busy; run the lookup again if it could not be
   reached.
2. **Stop and tell Dan** when the album is already featured, when its release year has no
   published edition, when the year Dan gave disagrees with the original release year, or
   when Dan mentions a rating below 5.0 (it cannot be a late discovery). When Dan gave no
   year, use the original release year the metadata establishes. Never ask for a rating:
   5.0 is implied.
3. **What a script cannot read:**
   - _RateYourMusic_ refuses automated requests; do not fetch its pages by script, directly
     or through an archive. Take the album page from Dan or a web search, and the primary
     genres from a web search limited to `rateyourmusic.com`. Search results list primary
     and secondary genres together and their snapshots differ: store only the primaries
     the results agree on, and name in the report every genre line Dan should confirm.
   - _Spotify_ has no keyless search. A web search limited to `open.spotify.com` finds the
     album page; verify it with `--spotify` (title, artist and track count come from
     Spotify itself).
   - Anything that cannot be confirmed is left out (search links and no genre line are
     valid) and listed in the report.
4. **Title and artist** are stored as Dan wrote them (RYM's canonical title), whatever
   suffix or casing a streaming service uses.
5. **Cover:** Dan puts covers in `imports/artwork/Late Discoveries/`, named after the
   artist or the album; the add script finds the file there (or in
   `imports/artwork/{year}/`, named after the album or the slug) and leaves the original
   in place. Use a supplied cover in preference to the lookup's cover URL, which is the
   fallback through `--artwork`. A file named after the artist alone is accepted only for
   that artist's first late discovery. Look at the cover; it should be the album's, square
   and at least 600px.
6. **Add** with `npm run add:late-discovery`, in the order Dan listed the albums (within
   one day the album added last is shown first): `--artist`, `--album` and `--year` are
   required; `--genres "A, B"`, `--rym`, `--spotify`, `--apple` and `--artwork <file|url>`
   carry what was confirmed; `--discovered <year>` and `--comment-en` / `--comment-pt` only
   when Dan gave them. `--bandcamp` is for an album the streaming services do not carry,
   or when Dan asks for it. There is no rating to pass; `--rating <n>` only checks a rating
   Dan stated and refuses anything below 5.0. It validates everything, stores the cover and
   appends the record; `--dry-run` previews.
7. **Verify:** `npm test` (validates the file and the covers, that each discovery counts
   once under its release year as one album rated 5.0, and that listening and ranking
   statistics are untouched), `npm run check:overrides -- late`, `npm run lint`,
   `npm run check`, build. Look at `/{year}#late-discoveries`, the year's statistics,
   `/late-discoveries` (both filters) and `/stats` (each section's switch on and off), on a
   phone width too. When a discovery brings an artist into the twelve
   repeat artists shown on `/stats`, add their image with `npm run add:artist-image`.
8. **Commit** the JSON and the cover(s). Do not push or deploy.

To correct a discovery (a link, a discovery year or comment Dan gives later), edit its
record in the JSON by hand; for links, run `npm run check:overrides -- late` afterwards. To
remove one, delete the record and its cover. `npm test` checks the result either way.

---

# URLs

The intended URL model is:

`/` → newest available year

`/2026`
`/2025`
`/2024`
etc.

`/stats` → cross-year statistics

`/late-discoveries` → every late discovery

The archive goes back to 2016, the first edition.

Do not hardcode routing around any single year.

---

# Languages

The website is bilingual:

- English (`en`) — the DEFAULT locale
- Brazilian Portuguese (`pt-BR`) — the secondary locale

Users can switch between BR and EN.

Portuguese is shareable through the URL: `?lang=pt-BR` (for example `/2025?lang=pt-BR`).
`?lang=en` is accepted but English URLs are normally clean.

Locale precedence: URL `?lang` › saved preference › English default.

Language preference persists locally. Internal links keep `?lang=pt-BR` while the
visitor is in Portuguese so the displayed URL stays shareable.

Social/Open Graph metadata is deliberately English-first, even for `?lang=pt-BR`
share links, and `?lang` never appears in canonical URLs.

Do not duplicate entire page components for each language.

Store translated editorial/UI text cleanly in data or translation structures.

Do NOT translate:

- artist names
- album titles
- RateYourMusic genre names

unless explicitly instructed otherwise.

---

# Year identity

The website uses one consistent design system across all years.

However, each year can have its own accent color and subtle visual identity.

The yearly data should be able to define this without modifying components.

Keep central design tokens for concepts such as:

- page background
- surface/background variation
- primary text
- muted text
- subtle borders
- accent
- year accent
- display typography
- body typography
- content widths

Do not scatter arbitrary theme colors throughout components.

---

# Typography

Typography is an important part of the site's identity.

Use a restrained editorial typography system.

Keep font configuration centralized.

Do not use many different fonts.

Font choices should remain easy to replace during design iteration.

---

# Album ranking visual hierarchy

The ranking must visually communicate importance.

Do NOT render every album as an identical card.

The intended hierarchy is:

## Rank 01

The winner receives major editorial treatment.

- very large artwork
- enormous `01`
- strong typography
- artist
- album
- genres
- restrained service links

## Ranks 02–05

These remain visually prominent.

On desktop they generally use a two-column presentation.

## Rank 06 onward

Desktop uses a more compact ranked-list treatment.

Mobile can switch back to a more artwork-oriented grid where appropriate.

Always use leading-zero ranks:

`01`
`02`
`03`
...
`20`

Ranking numbers are part of the site's visual identity.

---

# Genres

Genres should appear as understated metadata.

Example:

`Art Rock · Experimental Rock · Post-Rock`

Do not use colorful genre badges/pills unless the design direction is explicitly changed later.

---

# Album links

Albums can contain links to:

- Spotify
- Apple Music
- RateYourMusic

Keep service links visually restrained.

Do not turn them into large CTA buttons.

Album artwork should normally link to its RateYourMusic album page.

External links should be accessible and behave appropriately.

---

# Artwork

Production album artwork should be stored locally whenever practical rather than relying permanently on hotlinked third-party artwork.

Use an organized structure similar to:

`static/artwork/{year}/...`

Use stable square aspect ratios.

Avoid layout shift.

Lazy-load artwork below the initial viewport where appropriate.

Do not unnecessarily lazy-load the primary artwork visible immediately near the top of the page.

---

# Statistics

Every year can include:

- total albums rated
- comparison with previous year
- distribution of ratings

Every rating percentage is `bucket count / stated total albums rated`. The total stated in
the yearly source is authoritative and the bucket counts are authoritative as written; when
they disagree, keep both, warn in diagnostics, and never normalize the buckets or substitute
their sum for the denominator (`src/lib/utils/ratingShares.ts`, covered by `npm test`).
When a section counts late discoveries, each adds one album to the 5.0 bucket and one to
the denominator: `(bucket count + discoveries) / (stated total + discoveries)`, still never
the bucket sum. The stated total itself never changes (see Late Discoveries).

The rating distribution should use lightweight horizontal bars created with HTML/CSS/Tailwind.

Do not introduce a charting library for this.

The statistics should look like editorial information, not business analytics.

---

# Playlist

Each year includes a Spotify playlist of favorite songs.

The playlist should be embeddable in the yearly page and also provide an external Spotify link.

The playlist section is part of the publication, not an afterthought.

---

# Social sharing

Every year page and `/stats` has two share cards in `static/social/`, rendered by
`npm run generate:social` from the production data (year, Top N, albums rated, accent,
cross-year totals) and the hero collages: a 1200×1200 square for `og:image`, because
WhatsApp renders a sent link as a large square card, and a 1200×630 landscape for
`twitter:image` and large previews. Both carry the same editorial content (kicker, year,
subtitle, author, Top N · albums rated), each composed for its own format. Cards never
reveal the ranking or the winner.

Open Graph and Twitter metadata is English-first and uses these cards. A `?lang=pt-BR`
share link gets the same preview, and `?lang` never appears in canonical or `og:url`.

Publishing a new year includes running the generator and committing its output
(`static/social/{year}.jpg`, `static/social/{year}-square.jpg`, the two `stats` cards and
`src/lib/data/socialCards.json`).

Card URLs in the metadata carry a content version: `/social/{name}.jpg?v={hash}`, where the
hash is the first 10 hex characters of the SHA-256 of the image bytes, recorded per card in
`socialCards.json` by the generator. A re-rendered card gets a new URL and an unchanged card
keeps its URL, so link-preview crawlers that re-read a page fetch the current image; nothing
is ever bumped by hand. Only image URLs are versioned: page URLs, canonical and `og:url` stay
clean (share `/2026`, never `/2026?v=…`), and there is one public edition per year.
`npm test` fails when a card on disk no longer matches the manifest. This cannot make
WhatsApp drop a preview it has already cached for a page URL.

---

# Motion

Motion should be subtle.

Appropriate examples:

- slight artwork scale on hover
- restrained opacity/color changes
- ~150–250ms transitions

Avoid:

- dramatic page animation
- flip cards
- unnecessary parallax
- excessive entrance animations

Respect `prefers-reduced-motion`.

---

# Accessibility

Maintain:

- semantic HTML
- useful alt text
- keyboard accessibility
- visible focus states
- sufficient contrast
- accessible external links
- reduced-motion support

Accessibility should be integrated into the implementation rather than added as a final patch.

---

# Code quality

Prefer:

- small focused components
- clear names
- explicit TypeScript types
- reusable data structures
- simple solutions
- readable code

Avoid:

- premature abstractions
- enormous components
- duplicate markup
- magic values scattered throughout files
- cleverness for its own sake

Keep visual/layout components separate from yearly content data.

---

# Working style

Before making a substantial architectural change, inspect the existing project and understand the current structure.

Preserve existing working functionality unless the requested task requires changing it.

Do not redesign established product decisions on your own.

When a prompt specifies a visual/product decision, implement that decision rather than substituting your own concept.

Small implementation improvements are welcome when they preserve the product intent.

If something is ambiguous, prefer the simplest implementation consistent with this file and the current request.

Do not add unrelated features.

---

# Verification

After meaningful code changes, run the relevant available project checks.

Typically this includes the appropriate equivalents of:

- formatting
- linting
- type/Svelte checking
- build

Fix errors introduced by your changes before considering the task complete.

Do not claim something works without running the relevant available check when it is practical to do so.

---

# Important

This file contains persistent project rules.

Individual prompts will provide the current task and may contain more specific requirements.

When a task-specific instruction and this file differ, follow the more specific current task unless doing so would fundamentally contradict the architecture of the project.

---

# Git workflow

The project is under Git version control (branch `main`).

- Inspect `git status` before starting substantial work.
- Never discard or overwrite unrelated user changes.
- Never use destructive Git commands such as `git reset --hard`, `git checkout -- <file>` on user changes, or force pushes unless explicitly instructed.
- After completing a discrete requested feature or design iteration, run the project checks (format, lint, svelte-check, build). Once they pass, create a concise Git commit for that milestone unless Dan explicitly says not to.
- Do not amend or rewrite previous commits unless explicitly asked.
