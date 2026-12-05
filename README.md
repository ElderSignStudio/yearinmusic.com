# Year in Music

Personal annual music archive: one ranked album list and one Spotify playlist per year, bilingual (English default, Brazilian Portuguese via the BR/EN switch or `?lang=pt-BR`), built as a static SvelteKit site.

## Commands

```sh
npm run dev      # dev server
npm run build    # static build to ./build (adapter-static, fully prerendered)
npm run preview  # serve ./build (restart after rebuilding)
npm run check    # svelte-check
npm run lint     # prettier + eslint
npm test         # node:test regression tests (tests/), e.g. the statistics denominator rule
npm run lookup:album -- "<artist>" "<album>"   # research an album for Late Discoveries (read-only)
npm run add:late-discovery -- --artist … --album … --year …   # add it (see below)
npm run format
```

## Adding a year

1. Create `src/lib/data/years/<year>.ts` exporting a `YearData` object (see `src/lib/types/year.ts`).
2. Put artwork in `static/artwork/<year>/01.webp … 20.webp` and reference it from the data.
3. Register the year in `src/lib/data/years/index.ts`. The newest year becomes `/`, and `/<year>` is prerendered automatically. The cross-year page at `/stats` is derived from the registered years (`src/lib/data/years/acrossYears.ts`), so it updates on its own..

Each year chooses its own accent via `theme.accent`; everything else comes from the shared design system in `src/routes/layout.css`.

## Structure

- `src/routes/` — `/` (newest year) and `/[year=year]`, both rendering `YearPage`; `/stats`, `/late-discoveries` and special editions (`/[edition=edition]`).
- `src/lib/components/` — hero, intro, stats, ranking (winner / featured / list), playlist, archive, chrome.
- `src/lib/i18n/` — `locale.svelte.ts` (locale state, `?lang` parsing, localized links, localStorage) and `translations.ts` (UI strings). Precedence: URL `?lang` › saved preference › English. Metadata/Open Graph stays English even for `?lang=pt-BR` links.
- `src/lib/data/years/` — one file per year plus the registry.
- `src/routes/layout.css` — design tokens, fonts (Newsreader + Inter, self-hosted via Fontsource), Tailwind/daisyUI setup, shared utilities.
- `src/lib/site.ts` — `SITE_URL` for absolute canonical/Open Graph URLs; set it once the domain is chosen.

## Importing a year from RateYourMusic

The source of truth for each year is a RateYourMusic list page saved from the browser. Nothing is fetched live from RYM, Spotify or Apple Music.

1. Open the yearly list on RYM and save the page as "Webpage, complete". Keep both the `.html` file and its `*_files/` companion folder together, under `imports/rym/`.
2. Import the list:

   ```sh
   npm run import:rym -- imports/rym
   ```

3. Read the import report. Warnings (for example, a total written in the text that differs from the sum of the rating buckets) still produce output; structural errors (no albums, no year) do not.
4. Optionally drop higher-resolution covers into `imports/artwork/<year>/<artist-album>.(jpg|png|webp)`. The artwork report lists each album's slug. A file may also be named after just the album title or just the artist in any casing (`Pachinko.jpeg`, `moron police.jpg`) when that name is unique within the year; a leftover file within a typo or two of one unmatched album (`doid bishop.jpg`) is used too, and flagged in the report for review.
5. Resolve the artwork:

   ```sh
   npm run enrich:artwork -- 2025          # one year ("all" for every generated year)
   npm run enrich:artwork -- 2025 --force  # re-encode even if files already exist
   ```

6. Paste exact Spotify and Apple Music album URLs into `src/lib/data/years/manual/<year>.ts`. Every album is listed by stable slug with its rank, artist and title in a comment; leave a value empty to keep the generated search link. Exact links are optional: the search fallbacks work on their own, and each service is resolved independently. Set a value to `null` when the album is not on that service at all; the site then shows no link for it instead of a search. An optional `bandcampUrl: '…'` adds a Bandcamp link (for example for an album that is only sold there); it has no fallback and the icon only appears when it is set. The same entry can carry `album: '…'` when RYM lists the release under another name (for example a single's title); the site displays that title and the enricher also accepts cover files named after it; `rymUrl: '…'` likewise replaces the entry's RateYourMusic link when the list points at the wrong release. Two editorial corrections are also possible: `artist: '…'` displays the full credit when the import shortens a collaboration to its first artist (it also drives the search fallbacks and the cross-year artist statistics; the slug stays the same), and `primaryGenres: ['…']` supplies the genres when the RYM entry has none.
7. Check progress and catch typos:

   ```sh
   npm run check:overrides -- 2025
   ```

8. Generate the hero background collage from the year's covers (deterministic, one WebP per year):

   ```sh
   npm run generate:hero -- 2025
   ```

9. Publish the year: create `src/lib/data/years/<year>.ts` that calls `createYear(generated, overrides, editorial)` with the accent, the Brazilian Portuguese intro and any other editorial values (see `2025.ts`), then add it to `src/lib/data/years/index.ts`. The newest registered year becomes `/`. If the list is a Top N plus unranked extras, name those extras in `bonusSlugs` (see `2024.ts`); they are rendered after the ranking without a number, and the remaining albums must form a contiguous 1..N list that matches the list title.
10. Generate the social-preview cards: a 1200×1200 square (`og:image`, which WhatsApp renders as a large square card) and a 1200×630 landscape (`twitter:image`), both carrying the same editorial content. The script reads the published data, so run it after step 9; it renders the year's pair from its hero collage and always refreshes the cross-year `/stats` pair:

    ```sh
    npm run generate:social -- 2025   # one year; no argument renders every year
    ```

    Special-edition covers tile the hero collages of the years they span, and only the full run (no argument) renders them, so run it whenever a spanned year's collage changes. Unaffected cards come out byte-identical.

    Commit `static/social/` and `src/lib/data/socialCards.json` together: page metadata only references cards listed in that manifest, and falls back to the #1 artwork otherwise.

    The manifest maps each card to a short hash of its bytes, and the metadata uses it as a cache-buster: `og:image` is `https://yearinmusic.com/social/2026-square.jpg?v=<hash>`. When a correction re-renders a card, its image URL changes on its own, so preview crawlers that re-read the page fetch the new card; unchanged cards keep their URLs. There is no version number to bump, and the URLs you share (`https://yearinmusic.com/2026`, `?lang=pt-BR`) never carry one. `npm test` fails if a card was edited without re-running the generator. WhatsApp also caches each page URL's preview on its own schedule, which no image URL can override.

**Composition.** `src/lib/data/years/compose.ts` turns the three inputs (generated JSON, manual links, editorial config) into the `YearData` the page renders. Exact manual links win per service; empty ones fall back to the generated search links. Components never see import-specific fields.

**Generated vs hand-authored.** `src/lib/data/years/generated/<year>.json`, `static/artwork/<year>/`, `static/social/` and `src/lib/data/socialCards.json` are written by the scripts and tracked in Git; re-running the scripts is safe and deterministic. `src/lib/data/years/manual/<year>.ts` is written by hand and never touched by any script; for a new year, copy the structure of an existing file and register it in `manual/index.ts`. Hand-authored presentation data such as `src/lib/data/years/<year>.ts` is likewise never regenerated.

**Import.** The importer reads only the fields the site needs: list title and URL, the introduction paragraphs, the stated statistics, the yearly playlist URL and each ranked album's stable slug, artist, title, release year, RYM URL, genres, descriptors and artwork reference. Percentages are never copied from the page; the site derives every one of them as bucket count ÷ the total stated in the text ("I rated 157 albums"), which is the year's official albums-rated figure. Bucket counts are kept exactly as written: when they sum to something else, both values are kept, the import warns, and the stated total remains the denominator (so the shares need not add up to 100%). See `src/lib/utils/ratingShares.ts`. Re-importing a year keeps the artwork paths that enrichment already wrote. Spotify and Apple Music links are search fallbacks (`streamingLinksAreSearchFallbacks: true`) until exact links are supplied in the manual file.

**Artwork.** The enricher copies or downloads each cover, checks its real dimensions, and stores one normalized WebP per album at `static/artwork/<year>/<artist-album>.webp`, recording the public path in the album's `artwork` field; the site never depends on RYM image URLs. Sources are tried in order: a hand-supplied file, the CDN reference captured from the saved page, then the thumbnail the browser saved. RYM's CDN only serves each rendition under its own hash, so a saved page yields 150px covers at best. Images are never enlarged, cropped, filtered or recolored; non-square covers are kept as-is and flagged.

**Saved RYM pages can contain your logged-in session (tokens, account details, inline scripts).** The whole `imports/` folder is git-ignored for that reason. Do not commit those files or share them unnecessarily.

## Late discoveries

Amazing albums from a published year that Dan found after publishing that year's list. **Every late discovery is an album Dan rated 5.0 on RateYourMusic** ("Amazing" / "Incríveis"): a permanent editorial rule, not a default. The rating is implied, so it is never stored or passed in; the add script refuses an album Dan rated lower (`--rating 4.5` stops it), and `npm test` rejects a record whose `rating` is anything but 5. Rows show no rating (like ranked rows): the year section's introduction ("Amazing albums from 2018 that I only discovered after publishing my original list.") and the `/late-discoveries` introduction ("All are rated 5.0 on RYM (Amazing).") say it once. A rating, never a rank: late discoveries never get a ranking position or numeral and never join the Top N; each appears in a "Late discoveries" section on its release year's page and on `/late-discoveries`, most recently added first.

Everything comes from one file, `src/lib/data/lateDiscoveries.json`; covers sit with the year's artwork at `static/artwork/<year>/<artist-album>.webp`. The section, the header link and the stats switches appear with the first entry.

**Statistics.** Each statistics section that late discoveries can change has its own "Include late discoveries" switch beside its heading, affecting only that section. On `/stats` (the collection as it stands now) the switches start on; on a year page (the year as published) the switch starts off. Both defaults are `LATE_DISCOVERIES_COUNTED_BY_DEFAULT` in `src/lib/utils/lateDiscoveries.ts`. A section shows the switch only when it has a discovery to count (on a year page, only years with discoveries). Counted, each discovery is one more album rated 5.0 under its release year: albums rated and the 5.0 and 4.0+ counts rise by one, and every share is over the stated total plus the discoveries counted (still never the bucket sum). A note under the figures names the original lists' total ("Original lists: 1,276 albums rated."), and on a year page the comparison with the previous year stays between the original lists. On `/stats` the switches cover the big picture, great-or-better by year, Amazing by year, the rating profile, genres, and repeat appearances when a discovery's artist is among the twelve shown. Albums rated by year (listening), the busiest year, winners and Top 5 counts never change and have no switch. Bonus albums stay outside the statistics.

**Streaming links.** A late discovery's record in `lateDiscoveries.json` is its manual override layer, the equivalent of `src/lib/data/years/manual/<year>.ts`: no generated file sits beneath it and no script rewrites it (`import:rym` and `enrich:artwork` never read it; `add:late-discovery` only appends new records). To supply or correct a link, edit the record by hand:

```jsonc
{
	"slug": "willow-empathogen",
	"artist": "WILLOW",
	"album": "Empathogen",
	// …
	"spotifyUrl": "https://open.spotify.com/album/5jsfwcWxZIPtF5aaWx0mlL",
	"appleMusicUrl": "https://music.apple.com/gb/album/empathogen/1737442320",
	"bandcampUrl": "https://….bandcamp.com/album/…" // optional, no fallback
}
```

Use exact album pages (`open.spotify.com/album/…`, `music.apple.com/…/album/…`, never `geo.music.apple.com`). A missing field falls back to a search link, `null` hides the service, and each service is resolved on its own. The file is strict JSON: the comments above are only for illustration. Then check the links exactly as for a year (`npm test` also rejects malformed URLs):

```sh
npm run check:overrides -- late   # every late discovery
npm run check:overrides -- 2023   # the year's ranked albums, then its late discoveries
npm run lookup:album -- "<artist>" "<album>" --spotify <url> --apple <url>   # confirm a link
```

**Adding a discovery.** Dan names the album (and, when he knows it, the year he discovered it and a remark); the full step-by-step procedure, including what to stop and ask about, is in `CLAUDE.md` under "Adding late discoveries".

```sh
# 1. Research (writes nothing): original release year, RYM page, Apple Music page, cover URL,
#    Spotify/Bandcamp links, and whether the album is already on the site.
#    --rym, --spotify and --apple check links that are already known.
npm run lookup:album -- "All Traps on Earth" "A Drop of Light" --rym <url> --spotify <url>

# 2. Add. Only --artist, --album, --year and a cover are required; leave out what is unknown.
#    No rating to give: every late discovery is rated 5.0.
#    The cover is taken from "imports/artwork/Late Discoveries/" (a file named after the
#    artist or the album) unless --artwork names a file or URL.
npm run add:late-discovery -- --artist "…" --album "…" --year 2018 \
  --genres "Genre A, Genre B" --rym <url> --spotify <url|none> --apple <url|none> \
  --bandcamp <url> --artwork <file|url> \
  --discovered 2026 --comment-en "…" --comment-pt "…"   # only when Dan gave them

# 3. Check
npm test && npm run check:overrides -- late && npm run lint && npm run check && npm run build
```

`--dry-run` validates without writing. The add script refuses an album that is already ranked, a bonus album or an earlier discovery, a release year without a published edition, and (through `--rating`) an album rated below 5.0. RateYourMusic cannot be read by a script, so RYM genres (and an RYM page nobody supplied) are looked up by web search; without them the genre line is omitted and the artwork links to an RYM search. Spotify has no keyless search either: a web search limited to `open.spotify.com` finds the album page, and the lookup's `--spotify` confirms it. A cover file named after the artist alone is accepted only for that artist's first late discovery. Never guess a discovery year or write a comment on Dan's behalf. To correct an entry, edit the JSON; to remove one, delete its record and cover. The full editorial rules are in `CLAUDE.md`.

## Notes

- SvelteKit 3: `#lib/...` imports of TS modules need a file extension; param matchers live in `src/params.js` via `defineParams` (plain JS on purpose: the build imports it with bare Node, and Cloudflare's Node 22.17 cannot load a `.ts` file; reproduce that build locally with `NODE_OPTIONS=--no-experimental-strip-types npm run build`); `browser` comes from `$app/env`.
- Every year from 2016 to 2026 is published from real imported data. A year registered in the archive without data would be listed as coming soon.
