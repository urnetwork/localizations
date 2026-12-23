# URnetwork Interface Localizations

The single source of truth for **every** string in every URnetwork interface:
android, apple, windows, linux and the web extension.

`keys/*.yaml` is the store. Everything else is generated from it — the app
resource files are build artifacts and must never be hand-edited:

| platform | generated file(s) |
| --- | --- |
| android | `android/app/app/src/main/res/values*/strings.xml` |
| apple   | `apple/app/network/Shared/Resources/Localizable.xcstrings`, `apple/app/network/Shared/Resources/<locale>.lproj/AppShortcuts.strings` |
| windows | `windows/app/src/App/Strings/<locale>/Resources.resw`, `windows/app/src/App/Strings/windows-keys.txt` |
| linux   | `linux/app/po/*.po`, `linux/app/po/urnetwork.pot`, `linux/app/po/linux-keys.txt` |
| web     | consumed directly from `keys/` by `index.js` (no codegen) |

```sh
npm ci
npm run gen        # regenerate every platform
npm run check      # drift gate: fail if the committed output != the store
```

`npm run gen` writes into the sibling repo checkouts (`../android`, `../apple`,
…). Set `URNETWORK_ROOT` if they live somewhere else. The release build runs it
on every build (see `build/all/run.sh`).

## Schema

One file per key. The **file name is the key id** (snake_case, and also the
android resource name, the `.resw` name and the gettext `msgctxt`).

```yaml
description: "A label that shows the number of hosts for a split rule."
description_auto: true          # optional: xcode generated this comment, it may replace it
source: "%lld hosts"            # REQUIRED
translatable: false             # optional, default true
deprecated:                     # optional: platforms that no longer reference the key
  - apple
platforms:                      # which platforms reference the key today
  - android
  - apple
table: AppShortcuts             # optional, for apple: its string table (default Localizable)
aliases:                        # optional: legacy ids that must keep resolving
  - host_count_old
placeholders:                   # optional, ordered
  - name: count
    type: int                   # string | int | float
    precision: 3                # optional, float only
plurals:                        # optional
  select: count                 # the int placeholder that selects the CLDR category
localizations:
  en:
    one: "{count} host"
    other: "{count} hosts"
  ar:
    zero: "{count} مضيف"
    one: "مضيف واحد"
    # ...
```

### `source`

The English source text **exactly as it appears in the apple string catalog**,
i.e. the literal a SwiftUI `Text("…")` / `String(localized: "…")` produces. It is
the xcstrings key, so **changing it breaks the swift call sites**: change the
call site and `source` together.

It is normally identical to `localizations.en`, but not always — xcode stores the
raw literal as the key and a normalised form as the value (`"Don't see it? "` →
`"Don't see it?"`, `"Claim multiplier"` → `"Claim Multiplier"`). Both are kept.

For keys that are not on apple, `source` is simply the English text.

### `placeholders`

Canonical, **named**, ICU-style placeholders (`{count}`, `{code}`). Ordered: the
order here is the argument order. Codegen lowers them per platform:

| type | android | apple | windows / linux (C++) |
| --- | --- | --- | --- |
| `string` | `%1$s` | `%@` | `{}` |
| `int` | `%1$d` | `%lld` or `%d` | `{}` |
| `float` + `precision: 3` | `%1$.3f` | `%.3lf` | `{}` |

Apple uses whichever conversion `source` already contains (`%d` for a Swift
`Int32`, `%lld` for an `Int`), so the key stays byte-exact. Values with two or
more placeholders are emitted positionally (`%1$@ … %2$@`, `{0} … {1}`) so that a
translation may reorder them.

Markers that are **not** placeholders (`{link}`, `{terms_start}`) pass through
untouched — only names declared in `placeholders:` are substituted.

### `plurals`

`plurals.select` names the `int` placeholder that selects the category, and each
locale's value becomes a map of **CLDR cardinal categories** instead of a string.
Only the categories a language actually has may be used — `ar` has
zero/one/two/few/many/other, `ja`/`ko`/`zh`/`th` have only `other`. The generator
emits android `<plurals>`, apple `"variations": { "plural": … }`,
`<id>.<category>` entries in `.resw`, and gettext `msgid_plural` / `msgstr[n]`.

A non-`other` category may omit the placeholder — several languages spell the
count out (`"مضيف واحد"` = "one host") rather than printing the digit.

**Never** inflect a count in the interpolation
(`"\(n) host\(n == 1 ? "" : "s")"`): it bakes English morphology into the string
and is untranslatable in every other language. Use a plural key.

### `translatable: false`

Product names and non-UI literals: **URnetwork, UR, Bittensor, Solana, USDC,
TAO, Polygon, Stripe** and the like, and the technical identifiers a user must
see verbatim, such as the transport names `H1`, `H3`, `whodis`, `whodis pump`
and `P2P`. They are emitted only into the base (English) file — android gets
`translatable="false"`, apple gets `"shouldTranslate": false` — and never reach
a translator. A label or a line of help text is UI on whatever page it sits,
the developer pages included; see [Locales](#locales).

`npm run check` also enforces the weaker rule for prose: if the English contains
a product name, every translation must contain it too, unchanged. (`values-fr`
used to ship `URréseau`, `values-de` `URnetzwerk`, `values-el` `URδίκτυο`…)

### `aliases`

Published web ids that lost their file name to an android id — android's id wins
(`continue` is not even a legal android resource name, hence `continue_txt`).
`index.js` resolves an alias to the same key object, so
`chrome.i18n.getMessage("continue")` keeps working.

### `deprecated`

Platforms that no longer reference the key. Apple's catalog keeps such entries
and marks them `extractionState: stale` — xcode's own behaviour. The key is not
deleted, so no translation is ever lost.

A key is *dead* once every platform in `platforms` is also in `deprecated`, or
once `platforms` is empty and `deprecated` is not (android retires a key by
dropping itself from `platforms`, since its generator has no stale state). Dead
keys are left out of the Windows and Linux outputs, which otherwise carry every
key in the store.

That is why a desktop app's tag matters even though its catalog carries keys it
is not tagged for: a key the Linux app looks up but only android is tagged for
dies the day android retires it, and the Linux page reads English again (the
Earnings page lost `net_points_earned` that way). So the Windows and Linux
outputs also include the ids of the keys tagged for the app and not deprecated
by it (`windows-keys.txt`, `linux-keys.txt`), and each app's catalog test fails
on a lookup whose key is not on its list: tag the key with the platform that
looks it up, in the same change as the lookup. It also fails on a key on its
list that nothing looks up: when an app stops looking a key up, move its
platform from `platforms` to `deprecated` (as android does), so the tag does
not keep the key alive in the desktop catalogs for nothing.

### `email`

The onboarding emails (`mmm/onboarding/templates`) are store-keyed too, tagged
`platforms: [email]`. No generator emits them: `mmm/onboarding/build.mjs` reads
`keys/` directly and renders one Brevo template per locale, lowering `{name}`
placeholders to Brevo's `{{ params.name }}`. Keys that only `email` references
are left out of the Windows and Linux catalogs as well.

### `table`

Apple reads a string from a named table, `Localizable` unless the key says
otherwise.

`Advanced` is a second catalog, `Advanced.xcstrings`, for a source that already
means something else in `Localizable`.

`Sidecar` is a third, `Sidecar.xcstrings`, for the five-tab app's words. Its
entries are keyed by the key id and not by the English, so two keys that read
alike stay two; the app looks a word up by its id (`SidecarWords`). Android's
sidecar keys come to it with

```sh
node gen/tag-apple-sidecar.mjs <id>...   # adds `- apple` and `table: Sidecar`
npm run gen:apple
```

which refuses a key Apple already has: that one is looked up by its English.
A key whose description names DESIGN-UI.md, or one of its screens as in
"(T7)", and that lists `apple` without `table: Sidecar`, fails the build.

`AppShortcuts` holds the phrases Siri matches to run an App Shortcut (`Shortcuts.swift`'s `AppShortcutsProvider`), which Apple
reads only from a table of that name. It is generated as one
`AppShortcuts.strings` per language (`<locale>.lproj/`, next to
`Localizable.xcstrings`): its String Catalog form, `AppShortcuts.xcstrings`,
needs an iOS 17 deployment target, and the app deploys to iOS 16.

An App Shortcuts key is tagged `apple` only, and the Windows and Linux outputs
leave it out (it means nothing outside Siri). Its `source` is the phrase as
xcode extracts it, with the app's name as `${applicationName}`, which every
translation keeps exactly once (the build rejects a phrase without it; Siri
fills in the app's name and its synonyms). Siri speaks only some of the store's
languages, so the phrases are translated into exactly `SIRI_LOCALES` (in
`gen/store.mjs`), and no two phrases of a language may read alike, or Siri has
two intents to choose from. `gen/app-shortcuts.test.mjs` holds the store to
that, and the apple app's `AppShortcutsCatalogTests` holds the generated
tables to `Shortcuts.swift`.

### Drafts

Growth copy is approved by the owner in English before anyone translates it
(G13 in `mmm/GROWTH-GUARDRAILS.md`). Until then the key is a draft: its
`description` opens with `DRAFT (G13, owner approval pending)` (`DRAFT_MARK` in
`gen/store.mjs`), and it carries `en` alone. The coverage test asks a draft for
`en` only, and `gen/beta-strings.test.mjs` fails on a draft that carries any
other locale. Every app would show a draft's English in every language, so no
release carries a draft until it is approved. Approving it is one change: drop
the mark from the description and add every locale the key needs.

## Locales

30: `en ar cs de el es es-419 es-MX fa fr he hi id it ja ko nl pl pt pt-BR pt-PT
ru sv sw th tr uk vi zh zh-HK`

`ar`, `fa` and `he` read right to left. Each app lays them out from the
platform's own direction for the language, so a translation carries no
direction marks (Persian's are checked in `gen/turkish-persian.test.mjs`).

BCP-47, except that Simplified Chinese is `zh` (what android's `values-zh` and
the published web package already use). `zh-HK` is Traditional.

Each platform emits the locales it actually supports; the maps live in
`gen/store.mjs`:

* **android** — the 22 `res/values*` dirs (`es-MX`→`values-es-rMX`,
  `pt-BR`→`values-pt-rBR`, `zh`→`values-zh`, …), and `res/xml/locales_config.xml`,
  the same languages as BCP-47 tags: the manifest's `android:localeConfig`, which
  the system's per-app language settings and the app's Language setting read
  (Android 13 and later). A locale added to the map is offered there too; commit
  the regenerated file with the new `values-*` dir.
* **apple** — the 29 in the catalog (`zh`→`zh-Hans`). `sw` is absent from the
  xcode project's `knownRegions`, so it is not emitted; adding it means adding it
  to `APPLE_LOCALE` *and* `knownRegions`.
  App Shortcuts phrases are translated into the 20 that Siri speaks
  (`SIRI_LOCALES`).
* **windows / linux** — all 30.

Adding a locale to a platform = adding it to that map. The translations are
already in the store.

That holds because every live key carries all 30, whatever its platforms emit
today; a key that only the ur.io site uses carries the site's six (`en de es ru
zh ar`). A missing locale fails no build, it just shows that one string in
English, so `gen/locale-coverage.test.mjs` checks it (`requiredLocales` in
`gen/store.mjs`). Translate a new key into every locale it needs, unless its
English is a draft (see [Drafts](#drafts)).

The developer and diagnostics pages follow the same rule as every other screen:
their labels, values and help text are translated, so a page never mixes the
reader's language with English. Only a literal a user must see verbatim stays
English everywhere, as `translatable: false`: a product name, a transport name
(`H1`, `H3`, `whodis`, `whodis pump`, `P2P`, and `p2p` as an exit state) or a
protocol or metric token such as `DNS` or `TTFB`. The coverage test asks those
keys for `en` alone.

## Register

Each language addresses the reader one way, its corpus majority: German *du*,
Spanish *tú*, Japanese polite *desu/masu*, Russian *вы* (held by
`gen/locale-consistency.test.mjs`), and so on. Write a new translation in the
register the language's other strings use.

**French (`fr`) uses *vous*** (owner, 2026-12-16), and always in:

* every notification: the connection reminders, the data and plan alerts, the
  trial reminder and the state notices;
* the welcome-back sheet, and the settings line that describes the reminders.

Two exceptions keep *tu*: the onboarding and re-engagement emails
(`platforms: [email]`), written as a personal note, and text one person sends
another, such as the referral share message. Siri phrases (`app_shortcut_*`)
keep the imperative people speak. A key shared by an email and an app screen
(the welcome-back sheet's `email_re_*` lines) is written impersonally, with
neither *tu* nor *vous*, so it reads right in both. The Connect button's label
(`connect`, "Connecte") is quoted as it is wherever a string names the screen.

## Web

`index.js` reads `keys/` directly. `loadAllKeys()` returns the keys that opt into
`platforms: [web]` (plus their aliases), which is exactly the set the extension
had before the store absorbed the app corpora; `loadAllKeys({ platform: null })`
returns everything. Values are always strings — a plural key collapses to its
`other` form, with the full category map still on `key.plurals.forms`.

## Development

You can run `npm pack` to bundle it locally and then `npm install ./path-to-localizations-archive.tgz` to install it into your URnetwork interface project for testing.

## Deployment

- Make sure everything is committed and pushed to the main branch.
- Make sure you're logged into npm with `npm login`.
- Run `npm pack --dry-run` to see what will be included in the package.
- If everything looks good, run `npm run release:patch` to publish the package. There are also `release:minor` and `release:major` scripts available for versioning.

## Release notes

`release-notes/latest.yaml` is the release note every app bundles; tapping the
version in Account opens it. `npm run gen` copies it, validated, into each app
as JSON (`gen/release-notes.mjs` lists the paths) and the web reads it through
`loadReleaseNotes()`. Only the latest release is kept: replace the file for each
release. `en` is required; any other store locale may be added.

Every app shows it the same way. Tapping the version in Account (Settings on
the apps that keep the version there) opens a sheet titled `release_notes`:

1. the note's `title`;
2. `<version> · <date>`: the running build's version, as the tapped row shows
   it (ur.io: the site build's version), with the note's date (owner
   2026-11-19); the date is a calendar day (never shifted by time zone) in the
   reader's date format, the medium style where the platform has one;
3. the `intro`, then each section's optional heading over its bullets;
4. a Close button.

The language is the app's own UI language, matched in this order: that exact
store locale; the same language in another form, the bare language first
(pt-BR -> pt) and then another region (pt-PT -> pt-BR), never across Chinese
scripts (`zh` is Simplified, `zh-HK` Traditional; zh-TW and zh-Hant match only
zh-HK); else `en`. The note is laid out in its own language's direction, so the
English fallback reads left to right in an Arabic or Hebrew UI. A missing or
invalid file leaves the version row as it was, not tappable.

The release runner (build `all/run.sh`) uses the same note as its **static
changelog**: `node gen/release-notes.mjs --text` renders the `en` intro and
sections (not the title) as plain text, and every release note and store note
starts with it, above the changelog generated from the commits. With the
generated changelog turned off (`BUILD_URIO_CHANGELOG=0`) the static changelog
is the whole note.
