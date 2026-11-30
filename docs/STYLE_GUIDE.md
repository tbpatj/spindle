# Spindle style guide

Spindle follows Spotify's mobile design language first: dark surfaces, a single
accent color, bold type, generous tap targets and art-led layouts. The only
deliberate departure is the art itself: **songs are vinyl records, and what
holds them is the record's sleeve.** No artwork is ever pulled from Spotify.

## Principles

1. **Content first, chrome second.** Backgrounds are near-black; only the
   current song, the primary action and the record label carry color.
2. **One accent.** `--primary` marks what's active: now-playing title, shuffle
   on, liked heart, selected tab. Never use it for decoration.
3. **Records, sleeves, avatars.** What an item is decides its art (the
   `cover` prop on `MediaRow`, `MediaCard`, `MediaTile`):
   - a **song** is a `<Vinyl>` record; its label is the song's *ambience* color;
   - a **playlist or album** (anything that holds songs) is a `<RecordSleeve>`:
     an ambience gradient with ring wear. On a playlist page the record slides
     out of the sleeve and spins while it plays;
   - an **artist** is an `<ArtistAvatar>`: a round monogram in their color, so
     a link to an artist never looks like a song;
   - a **podcast** is a `<PodcastCover>` rectangle in the show's ambience color.
4. **Motion means playback.** Records spin only while their music plays. They
   roll in and out when songs change. Nothing else animates for show.
5. **Build from parts.** Pages compose existing components. Before adding a
   component, check the inventory below for one to extend.

## Color tokens

All colors are CSS variables in `web/src/lib/theme/themes.css`, exposed to
Tailwind as utilities (`bg-surface`, `text-muted`, …). A theme overrides only
these variables. Switch it with `theme.set('ember')`, or edit the token block.

| Token | Utility | Use |
| --- | --- | --- |
| `--primary` | `bg-primary`, `text-primary` | Active state, primary buttons, progress |
| `--primary-strong` | `…-primary-strong` | Gradients, pressed primary |
| `--on-primary` | `text-on-primary` | Icons/text on primary fills |
| `--secondary` | `…-secondary` | Second gradient stop (Liked Songs tile) |
| `--bg` | `bg-bg` | App background |
| `--bg-raised` | `bg-bg-raised` | Sheets, dialogs |
| `--surface` / `-hover` / `-press` | `bg-surface…` | Cards, tiles, chips |
| `--text` / `--text-muted` / `--text-subtle` | `text-text`, `text-muted`, `text-subtle` | Primary, secondary, tertiary text |
| `--border` | `border-border` | Hairlines |
| `--vinyl`, `--vinyl-groove`, `--vinyl-sheen` | — | Record rendering |

### Ambience colors

Spotify's public API doesn't expose a cover color, so Spindle derives one per
song (`web/src/lib/color/ambience.ts`):

1. FNV-1a hash of the song name, written as hex. The **last 6 hex digits** are an RGB color.
2. That color's OKLab hue is mapped into a band of `±--ambience-spread`
   degrees around the theme's `--ambience-hue`. Its lightness nudges
   `--ambience-l` by up to ±0.08.
3. CSS builds the final `oklch()` color, so every song is unique and stable,
   always on theme, and re-themes for free.

Apply it with `class="ambience" style={ambienceVars(name)}`, then use
`var(--amb)` (label, accents) or `var(--amb-deep)` (backgrounds, gradients).

## Typography

System stack (Inter where installed), matching Spotify's Circular metrics closely.

| Role | Size / weight | Example |
| --- | --- | --- |
| Display | 28–30px / 700, tight tracking | Collection & now-playing titles |
| Section | 20px / 700 | "Jump back in" |
| Row title | 15px / 500 | Song name |
| Row meta | 13px / 400, `text-muted` | Artist |
| Label | 11px / 500, uppercase + wide tracking for eyebrows | "NOW PLAYING" |

## Spacing, shape, touch

- 4px grid. Page gutter `px-4` (16px), the full player uses `px-6`.
- Radius: `rounded-card` (8px) for tiles/rows/mini player, `rounded-sheet`
  (20px) for sheets, full circles for buttons and records.
- Minimum tap target 40px (`IconButton md`). Primary play is 56–72px.
- Every pressable thing uses the `pressable` utility (scale to 0.96 on press).
- Respect safe areas with `--safe-t` / `--safe-b`. The shell reserves
  `--nav-h + --mini-h` at the bottom.

## Motion

| Motion | Spec |
| --- | --- |
| Record spin | 33⅓ rpm (200°/s), pauses in place |
| Record change | 650ms `cubicInOut`. Outgoing rolls out (translate ±110% + rotate), incoming rolls in from the other side. Direction follows next/previous |
| Sheet / full player | Slide up 260–380ms |
| Tonearm | Rests off the record when stopped, tracks inward with progress (600ms spring) |
| Reduced motion | All animations collapse to ~0ms |

## Component inventory

Atoms (`components/ui`, `components/vinyl`):
`IconButton`, `PlayButton` (primary | light), `LikeButton`, `Chip` (button or
link), `ExpandableText`, `ProgressLine`, `Spinner`, `Sheet` + `SheetAction`,
`Toaster`, `PullToRefresh`, `SearchField` (debounced), `Vinyl`, `RecordSleeve`.

Molecules (`components/media`):
`MediaRow` (the base list item) → `TrackRow`; `MediaTile` (home grid),
`MediaCard` (shelf or grid card), `Shelf`, `AmbienceHero` (artist and podcast
banner, optional bottom-right action). `MediaRow`, `MediaCard` and `MediaTile`
take `cover` ('vinyl' | 'sleeve' | 'avatar') or an `art` snippet, `TrackList` (rows + play rules + infinite
scroll), `TrackMenu` (action sheet).

Organisms:
`podcast/*`: `PodcastCover` (ambience rectangle), `PodcastCard`,
`PodcastGrid`, `PodcastPlayButton`, `EpisodeRow`, `EpisodeList`,
`PublisherRow`. Podcasts come only from the shows the user follows
(`library/followed-shows`); there is no podcast search.

`collection/CollectionView` (header + actions + list, shared by Liked Songs
and playlists), `home/*` sections, `layout/TopBar`, `layout/BottomNav`,
`player/MiniPlayer`, `player/NowPlaying`, `player/Turntable`,
`player/Transport`, `player/Tonearm`.

### Liked vs playlist lists

Both use `CollectionView`. Playlists pass `showLiked`, so rows show a filled
heart for songs that are also liked. Liked Songs doesn't, because every row
would have one.

## Writing components

- Svelte 5 runes only (`$props`, `$state`, `$derived`). Shared state lives in
  `.svelte.ts` classes (`player`, `liked`, `toasts`, `theme`).
- Keep markup files under ~200 lines of script + markup (styles excluded). If
  a file grows, extract a component or a `.svelte.ts` / `.ts` helper.
- Props go through a typed `Props` interface, and pass-through attributes use `...rest`.
- Use Tailwind utilities with theme tokens and avoid raw hex values in
  components. Put a `<style>` block in a component only when CSS can't be
  expressed as utilities (the vinyl rendering).
