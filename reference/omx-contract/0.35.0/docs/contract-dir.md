<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com> -->
# The contract directory

A package that owns definitions installs them as files into one shared directory, and every reader reads that
directory through one call. This page states the directory's layout, the schema words a file carries to live
there (`requires`, `source`, `render`), the refusals the reader names by code, and the `links` check. The bundled `data/`
stays the default input of every command; the directory is read only when it is asked for.

## Domains (owner ruling 2026-11-17, supersedes the layout below for every new definition)

The contract directory is keyed by DOMAIN, never by schema major (owner ruling 2026-11-25, below): a domain is a vocabulary with one
name for as long as it is used (`panel`, `gestures`, `look`), and the package that owns it today is metadata, so a
domain changes owner without a path, an include or a consumer's reference moving. Each domain is modelled as an
OpenAPI 3.1 document is (which is JSON Schema 2020-12, the format of our shapes, docs/shapes.md):

```
<contractdir>/<domain>/<domain>.json      ONE self-describing document
<contractdir>/<domain>/catalogs/<lang>.json   the translations of its words, one per language
```

```json
{ "$id": "https://openmixer.org/contract/panel",
  "x-omx-contract": "0.23",
  "info": { "title": "The panel vocabulary", "version": "1.0.0", "x-owner": "omx-panel", "x-stability": "experimental" },
  "components": { "schemas": { "PANEL_FAMILIES": { "...": "JSON Schema 2020-12 shape of the item" } } } }
```

- The schema of a domain document is `schema/domain.schema.json` (`https://openmixer.org/schema/omx-contract/v0/domain.schema.json`),
  exported as `@openmixer/omx-contract/domain.schema.json` and as the typed constant `domainSchema` of
  `@openmixer/omx-contract/domain-schema` (for `FromSchema`), installed beside `omx-contract.schema.json`. It says the
  shape; the rules a schema cannot say (the prefix rule, the `x-code` order, the groups, a title used twice) stay in the
  reader, and its description lists them.
- A words item is pure JSON Schema 2020-12: a `components.schemas` entry named by the item (`PANEL_FAMILIES`), its
  `description` the item's `doc`, its `x-since` and optional `x-why`, and a `oneOf` of one
  `{ "const": "<word as written>", "title": "<key, the name of the word's macro>", "description": "<one line>",
  "x-code": <int>, "x-text": "<the English source sentence>" }` per word, in their declared order. A word is any
  string (`-`, `fbs-fixed`), not only an identifier. An item's `x-since` is the `info.version` of its domain document
  that first carried it: an item a domain is created with says the domain's first version, and one added later says
  the version that adds it; never above the document's own `info.version`, and never a version of the owner package
  or of omx-contract (#123). A domain's `info.version` is the vocabulary's own version, as a protocol's is: it starts at
  0.1.0 and rises only when that domain's words or items change, never with its package's version (the owner's ruling
  of 2026-11-25; every domain was reset to 0.1.0 once). `omx-contract validate` refuses by name an item with no `x-since`, one that is not `MAJOR.MINOR.PATCH`, and one above its document's `info.version`; `omx-contract semver <previous tag>` refuses by name an item absent from its domain at that tag whose `x-since` is not the domain's `info.version` in the tree, or whose domain's `info.version` is what it was at the tag (#246).
  `omx-contract domain check <new.json> <committed.json>` compares a freshly generated document with the committed one and refuses by domain, item and word (one line each, exit 1): a word or item added or removed while `info.version` is unchanged, a word whose `x-code` moved at any version (new words are appended), and an `info.version` below the committed one; exit 0 prints one PASS line (omx-contract#124). One move is accepted (omx-contract#167): in a words item WITHOUT `x-c-codes`, a code is the word's position, so a word removed or inserted shifts the codes after it; the check prints one line per shifted word, naming that the item has no `x-c-codes`, before the PASS line. In an item with `x-c-codes` (in either document) any moved code stays refused, the refusal naming `x-c-codes`, and a reorder stays refused in every item. The removal or the insertion still needs its raised `info.version`. A `stable` domain (`info.x-stability`) is append-only within a major of its own `info.version` (omx-contract#89, the lane's ruling of 2026-11-24): an item or a word removed, and a code shifted, are refused unless the MAJOR rises, the line naming the domain, the item, the word and the major; an item or a word added needs at least a MINOR raise (a PATCH is refused). An `experimental` domain keeps the rules above (development phase: a removal is a MINOR, docs/data-layout.md); its first `stable` version starts its ratchet. `x-code` is the word's code, today its place in the order
  (the loader refuses another until a renderer carries a sparse code); translations stay in the catalogs, `x-text` is
  the sentence they translate. A word whose `x-text` names placeholders (`{path}`) stores them as `x-args`, the
  ordered list of their names (`"x-args": ["file", "want", "found"]`, the data form's `args`): stored, never derived
  from the sentence, because its order is the order a renderer (`<MACRO>_ARGS_INIT`) and a catalog read. The reader
  refuses by item, word and `x-args` (`contract.file.invalid`) an `x-args` that is not exactly the placeholders of the
  `x-text`, each once and no other name; one absent where the `x-text` names a placeholder; and one on a word with no
  `x-text`. A word whose `x-text` names no placeholder, or that has no `x-text`, carries none. A domain's catalog
  checks its placeholders against these args (`catalog-placeholders`); its keys are `<ITEM>.<word>` for every item,
  a codes item's words included. `validate` and
  `translate --check` refuse a bare code there and name the key (`catalog-key`), then open the domain with its reader and
  ask for every sentence back (`catalog-unreached`). An item C switches on carries `"x-c-codes": true`: the whole item becomes constants,
  its codes header (docs/render.md); one C also uses as struct fields or enum values carries `"x-c-xmacro": true` as
  well (ruling 5 of docs/runtime-data.md). `x-c-xmacro` without `x-c-codes` is invalid. An item's name starts with
  its domain's name in upper snake case (`PANEL_FAMILIES` in `panel`); a check refuses one that does not, naming the
  item and the domain, and so does an item that starts with a LONGER domain's prefix (`DSP_KERNELS_X` in `dsp`, when the
  read holds `dsp/kernels`): two codes headers never define one name. A name alone cannot say that `DSP_KERNELS_` is a
  domain, so the second rule compares against the domains of the read. Every other item renders nothing and is read
  at run time.
  Refusals reuse the reader's codes: a malformed document is `contract.file.invalid`, a `$id`, `info` or place that
  disagrees is `contract.manifest.invalid`, and an item name that breaks the prefix rule is `contract.item.prefix`. No two domains can declare one name: it would have to start with both domains' names, which the prefix rule refuses.
- A word may carry what the classic layout calls a `group` and a `from` (owner ruling 2026-11-17, omx-contract#81):
  - `group` is `x-group` on its `oneOf` entry: the `const` of a word of the words schema its item's `x-groups` names.
    The loader answers it with `omx_domain_word_group()` (3.21.0, behaviour-core decision 4): the group word as
    written, NULL for a word with none. `omx_domain_word_info` is unchanged, so the addition is one exported symbol
    and libomx-contract-domain's SONAME stays `libomx-contract-domain.so.0`.
  - `groups` of the classic item is its own words schema in the SAME domain document: the item names it as
    `"x-groups": "<SchemaName>"`, and the schema is read as any words item. Two domains never share a group schema.
  - `from` (the format terms a word is taken from) is `x-from`, one `{ "$ref", "x-term" }` per term: the `$ref` is the
    `$id` of the domain that declares the terms item plus the schema, `https://openmixer.org/contract/<domain>#/components/schemas/<ITEM>`,
    and `x-term` the term's key, so `{ "$ref": ".../omx-contract#/components/schemas/LV2_CORE_TERMS", "x-term": "latency" }`
    is the classic `from` string `LV2_CORE_TERMS#latency`. Until omx-contract's own data/ is migrated into domains, its
    items answer to the domain id `omx-contract`. A `$ref` to an item no installed file declares is refused by `validate`, rule `word-from`;
    a file path is never a reference.
  - `x-from` may also name a WORD of a words item (format ruling (a), 2026-11-20): the `$ref` names the domain and the
    words item, `x-term` the target word's `title` (not the word as written), so
    `{ "$ref": "https://openmixer.org/contract/xa#/components/schemas/XA_COLORS", "x-term": "deepBlue" }` names the
    word `deep-blue` titled `deepBlue` and is the classic `from` string `XA_COLORS#deepBlue`
    (test/fixtures/domain-from-words). Any domain's words item may be named, the document's own
    included. The word renders as it does with a terms reference: from its own `const`, `title` and `x-text`; a from
    adds nothing to a codes header, a vocabulary header or a rebuilt word but its `from` entry (docs/render.md).
  - The package or domain a `$ref` names is omx-contract, the document's own domain, its `info.x-owner`, or one
    `info.x-requires` declares (below). The read of a contract directory (`validate`, `render`) refuses a word's
    `x-from` naming any other (`contract.ref.undeclared`), for every domain it reads (of a domain rebuilt with
    `--with-domain`, the words it rebuilds). When the package or domain named is in the read (a declared one always
    is: it is held to be installed first), the read resolves the reference there and refuses by domain, item, word and
    reference: an item that package does not declare, or declared by another one
    (`contract.ref.unresolved`, `contract.ref.undeclared`); an item that is no words or terms item (a range, scalar,
    sheet or codes item, `contract.ref.unresolved`); a term or title the item lacks (`contract.ref.unresolved`). A
    declared package that is absent is `contract.package.absent`; no version is held (the devel wave 2026-11-24).
    A word taken from a WORD (format ruling 2026-11-20, `word-from-differs`) is that word, and carries exact copies:
    its `const`, its `x-code`, its `description` and its `x-text` are the target's, as written. Copies are required,
    never inherited (owner ruling (b), 2026-11-20): a field the target carries and the word does not is a difference,
    and a field neither carries is none. A word that differs, or lacks a copy, is refused by item, word and field: by `validate`, rule `word-from-differs` (the data form's `word`,
    its place in the item, `doc` and `text.en` against the target's), and by the read of a contract directory
    wherever the target is in the read (`contract.file.invalid`, naming `word-from-differs`). A term target is not
    compared: a word is never its term. Because the word carries its own copies, the runtime readers (which open one
    domain and never resolve `x-from`) serve the same description and text as a render, with no reader change. The
    comparison is one function, lib/word-from.mjs, for both.
    A reference to omx-contract or the owner when that package is not in the read (a domain rendered from its own
    `contract.d`) is left to `validate`, rule `word-from`, as before, which refuses a word or term that does not
    exist; but an item of the read is never taken for it: when another package of the read declares the item, the
    reference is refused by name (`contract.ref.undeclared`, naming the package that declares it).
    The runtime readers (libomx-contract-domain, `openDomainAt`) open one domain and neither read nor resolve `x-from`; the
    conformance suite holds both to opening such a word, and the build to each refusal.
- A word's `description` is optional, as a word's `doc` is in the classic layout: a word with none renders no comment.
- **Per-entry doc and source links (omx-contract#215, the lane's ruling of 2026-11-24).** A domain carries what a
  classic item that moves into it holds, so the move loses nothing and data/ can drop the item (one home: the reader
  refuses a second copy, `contract.item.duplicate`):
  - each word's or code's `doc` is its `description`, and its English text is its `x-text`: never one for the other
    (a code's `text.en` written as its `description` loses the doc). `render --target md`'s doc check refuses a word or a
    code of a domain with no `description` by page, item and word, as it refuses a classic one with no `doc`;
  - an item's `source` (the provenance and connector links, "`source`: provenance and connector" below) is its
    `x-source`, of the same shape: the domain schema's `$defs/source` (with `link`, `linkAt`, `oneLink`, `links` and
    `at`) is the classic schema's, held equal to it by test/domain-doc-source.test.mjs because the domain schema
    compiles standalone. Any item may carry one, with or without an `x-file`. Every read of a contract directory
    carries it into the item's `source`: the installed read (a domain read as a package of its own name) as much as
    `render --with-domain`. So `omx-contract links --contract-dir <dir> --package <domain>` lists a domain's links,
    `links --check` checks them against the owner's tree as it checks a classic item's (an absent symbol, an unread
    impl, a differing from), and `render --target md` prints them. A malformed `x-source` is refused by the schema
    and by the read (`contract.file.invalid`, naming the item). The runtime readers (the C loader, `openDomainAt`) do
    not read it: an item carrying one opens as before (test/fixtures/conformance, `item-source`).
  - A range, and a sheet or a scalar with an `x-file`, are in every read as their data form (docs/render.md), so their
    `x-source` reaches `links` as a classic item's does; one with no `x-file` reaches it through `--with-domain` only. A per-word source has no domain form,
    as it has no classic one.
  - The move, as proved on omx-clap's HOSTING_*_CODES (19 items, omx-clap#136 at 0ab8db1, fedora:45): the items
    leave data/ and the domain is their source; each item keeps its `x-file` and the codes header's block of the old
    file's `render` word becomes the domain's `x-render`, with a root `x-file` of its own (one source per file: an item
    the prefix rule keeps out of the domain, as HOSTED_STAGE_LIMITS, stays in the old file with the rest of its render
    word). The owner then renders and checks links through `--with-domain <contractdir>/<domain>`, as it does for any
    domain it rebuilds: the C spelling an impl's code uses (`CLAP_HOST_CODE_<NAME>`) is a name of the item only where
    that render word is read, so `links --check --package <domain>` over the installed read alone reports such an impl
    as `contract.source.unread`. Result: the read validates with one home, `links --check` checks the moved items' 5
    links among 22 with no problem, and clap_host_limits.h renders byte for byte; a rendered vocabulary's per-item
    comment names the domain document in place of the data file.
- A domain that renders as its data form (docs/render.md, 3.21.0) carries three more optional words: `x-render` on
  the document root with `x-file` (the data file's `render` block and that file's path); on each item `x-file` (the
  data path it came from), `x-kind` (`codes`, `words`, `set`, `verbs`, `terms`, `map`, `scalar` or `sheet`) and `x-source` (its `source`); on each
  word of a codes item `x-name` (the code's key, the macro stem); on a sheet `x-value` and `x-docs` (verbatim); and on a
  scalar `x-unit` and `x-value`. `x-text` and `x-args` keep their meaning above. They are read by `render
  --with-domain` (docs/render.md). A domain with none of them reads and renders as before.
  - `"x-kind": "codes"` (the default for a words item) rebuilds a data `codes` item, each word keyed by its `x-name`.
  - `"x-kind": "words"` rebuilds a data `words` item, each word keyed by its `title` (a word of a words item carries
    no `x-name`; the reader refuses one): `x-groups`, `x-group`, `x-from`, `description`, `x-text` and `x-args` as
    above, and (3.21.0, a unit list) the item's `x-dimensions` (a words item of the document) with each word's
    `x-symbol` (its symbol as written) and `x-dimension` (a word of that item), and any word's `x-uri` (3.21.0): the
    absolute URI a format spells the word as, of any scheme (`urn:openmixer:unit#dBoct` as much as an http LV2 URI),
    which a TTL writer reads; a value that is no absolute URI is refused, naming the word. A resource-hint item (V28, omx-contract#189,
    3.22.0) spells the data item's `units` and `bases` as `x-units` and `x-bases`, each the name of a words item of
    the same document (as `x-groups` is), its `extension` as `x-extension`, the object verbatim, and each word's
    `figureUnit` and `basis` as `x-figure-unit` and `x-basis`, each a `const` of the words item `x-units` or
    `x-bases` names; one without the item it names, or naming no word of it, is refused by item and word. They read
    and rebuild as the data form's keys, value for value. A data words item's `axes` and a word's `x`, `y`, `unit` and
    `scale` have no domain words yet: an item that needs them stays in `data/`.
  - `"x-kind": "set"` (3.21.0) rebuilds a data `set` of named ids: its words are the ids in their order, and
    `x-default`, one of its words, the default. Labels, values, a unit and a numeric id have no domain words yet. The
    runtime readers serve it as a words item.
  - `"x-kind": "verbs"` (3.21.0) rebuilds a data `verbs` item, each word a verb keyed by its `title`: `const` its
    wire word, `description` its doc, and `x-format`, `x-reply`, `x-codes` (`[{ "ref": "<ITEM>.<name>" }]`),
    `x-implemented-by` and `x-since` its `format`, `reply`, `codes`, `implementedBy` and `since`. `x-format`, `x-reply`
    and `x-implemented-by` are required; a word of any other kind carrying one is refused.
  - A code's `x-resp` and `x-transient` (3.21.0) are a reply code's `resp` and `transient`, and its `x-leaves-no-mark`
    (3.23.0) its `leavesNoMark`; a word of any other kind
    carrying one is refused. A codes item whose words carry `x-resp` is read as the data form's codes item (the one a
    verb's `x-codes` names), and each of its words needs its `x-name`.
  - `"x-kind": "terms"` (3.21.0) is a format's terms item: `x-format`, `x-spec`, `x-version` and optional
    `x-deprecated` the item's, and a `oneOf` of one word per term, `const` and `title` both the term's key (which may
    hold `.`, `/`, `+` and `-`), `x-code` its place and `x-term` the term as the data form writes it (its `uri` or `id`,
    `kind`, `status`, `by`, `issue`, `ruling`, ...). Its `kind` is a word of `TERM_KINDS` and its `status` a word of
    `TERM_STATUSES`, the two items of omx-contract's `term` domain. It rebuilds the data `terms` item; the build holds each term to the
    schema's term, and the runtime readers serve the item as words, the words the term keys.
  - `"x-kind": "map"` (omx-contract#191, owner ruling 2026-11-23) is one format's mapping table: `x-format` the
    item's, and a `oneOf` of one row per source field, `const` and `title` both the field as the format names it
    (`units:unit`, `clap_param_info.min_value`, `omx_clap_panel_display.meter_ids[0]`), `x-code` its place and
    `description` its doc. A row has exactly one outcome: `x-word` (the descriptor word it becomes, `{ word, transform,
    values? | factor? }`, `values` its lookup sub-table, a code token or unit IRI to its value), `x-extension` (`true`,
    carried in the extension bag) or `x-dropped` (`{ ruling }`, dropped by the ruling it names); and exactly one cover:
    `x-term`, the term link `<TERMS item>#<term>` into a terms item of the map's format (an `x-kind` terms item, its
    `x-spec` the standard it mirrors), or `x-from`, the link or URL of a field no terms item holds. A lookup value of a
    unit is a `PARAM_UNITS` id (its const; the `x-symbol` is display only), and a plugin unit with no standard id is a dropped row
    with its ruling, never a new spelling (plugin-hostd#215, decision 2). It rebuilds the data `formatMap` item
    (docs/descriptors.md, "The format maps"), each row `{ term, from, word, extension, dropped, doc }` keyed by its
    `const`, in the `oneOf`'s order. The reader refuses by item and row a row with no outcome or two (naming them), a
    dropped row without a ruling, a row that covers nothing or covers twice, a `title` that is not the `const` and an
    `x-code` out of place; `validate` refuses a term link that resolves to no term of a terms item of the map's format
    (rule `map-term`), wherever the terms item is in the read. The runtime readers serve it as words, the words the
    source keys.
  - `"x-kind": "scalar"` is an item of its own, with no `oneOf`: `description`, `x-since`, optional `x-why`,
    `x-source` and `x-file`, `x-unit` (a string, `""` for none) and `x-value` (a number, or true or false); every
    reader refuses another `x-value` and a missing `x-unit` by item. A scalar whose data value is a reference or a
    derivation has no domain form yet. The runtime readers serve it (`omx_domain_scalar()` in C, `Domain.scalar()` in
    TypeScript, [runtime-data.md](runtime-data.md)); every render carries it (docs/render.md), and with an `x-file`,
    `render --with-domain` also rebuilds it into its owner's package.
  - An item with no `x-file` is read at run time only: `render --with-domain` does not rebuild it and does not refuse
    it, so one domain may hold items rebuilt into data files and items that only the loaders read.
  - What the runtime readers (the C loader and `openDomainAt`, held to each other by test/fixtures/conformance) serve:
    words items (any `x-kind` of a words item, a terms item, its words the term keys, and a map item, its words the source keys), range items and scalar items. A sheet is not served by them: every render
    carries one with an `x-file` instead (docs/render.md). Both readers refuse a word whose `x-args` disagree with its `x-text`, as the
    build does.
- A domain's translations travel with it: `<contractdir>/<domain>/catalogs/<lang>.json`, the classic catalog of the owner
  (docs/data-layout.md, "Catalogs") whose `owner` is the domain's `info.x-owner`. `validate` reads them with the domain, a
  key is checked against the words of the domain, and the directory `catalogs/` is the only thing a domain directory holds
  beside its document.
- A consumer of a domain's words that is not a C or TypeScript render (a Python reader, a template) reads the domain
  document itself, `<contractdir>/<domain>/<domain>.json`; the json render of the whole read is not a reader of a
  domain's items.
- A range item is a `components.schemas` entry with `properties`: one per named parameter, each
  `{ "minimum": <number>, "maximum": <number>, "default": <number>, "x-unit": "<unit>", "x-scale": "<scale>" }`,
  `minimum` and `maximum` required, the others optional. A function of the C loader reads it
  (`omx_domain_range`, [runtime-data.md](runtime-data.md)).
- **A domain name is a slash-separated path** (`panel`, `dsp/kernels`, `formats/clap`): one segment or more, each a `name`
  of the grammar ([grammar.md](grammar.md): lower-case letters and digits from a letter, words joined by one `-`). The
  document of `dsp/kernels` is `<contractdir>/dsp/kernels/kernels.json` and its catalogs `dsp/kernels/catalogs/<lang>.json`;
  a one-segment domain is `<contractdir>/panel/panel.json` as before. The FILE path is `<contractdir>/<domain>/<last segment>.json`, named by the LAST segment; the `$id` is not a file path:
  it is `https://openmixer.org/contract/<domain>` with the whole domain path and no `.json` (`.../contract/dsp/kernels`). A C name made from a domain
  (its codes header, its macros) turns each `/` into `_`: `dsp_kernels_codes.h`, `OMX_DSP_KERNELS_*`. The C loader refuses
  an invalid name with `contract.file.invalid` before it reads anything.
- `$schema` is `https://json-schema.org/draft/2020-12/schema`, and nothing else is read.
- `$id` is the domain's stable URL, `https://openmixer.org/contract/<domain>`, and must name the directory it sits in. A domain refers to another by `$ref` to that `$id` (`https://openmixer.org/contract/<other>#/components/schemas/<Name>`),
  never to a file path, so a move of files breaks no reference.
- `x-omx-contract` (required, owner ruling 2026-11-25, "like OpenAPI") is the omx-contract FORMAT the document is
  written in, `MAJOR.MINOR` of the schema's `x-omx-schema-version` (`"0.23"`), as OpenAPI's top-level
  `openapi: "3.1.0"` names the format beside `info.version`. With no schema-major level in the path, it is the one place
  a domain document states its format: every reader (`validate`, the read of a contract directory, `openDomainAt`, the
  C loader libomx-contract-domain) and `install-contract-dir.sh --domain` refuse by name a document without it or not
  `MAJOR.MINOR` (`contract.manifest.invalid`), and one whose MAJOR is not the reader's (`contract.schema.major`); a
  MINOR above the reader's is read, as a minor adds and never narrows. It is the format's version, never the domain's.
- `info.version` is the DOMAIN's own semver, the one a consumer's floor is compared to (OpenAPI's `info.version`), never
  the format's; `info.x-owner` is the package that owns it now. Neither is read from the path.
- A domain is named after the package that owns it, or shares no name with an installed package (ruling V16). A domain
  named like a package shares the package's directory `<contractdir>/<name>/` ("The layout", one name, one directory)
  and is read whatever its name, never skipped (#125); a package directory holding nested domains and no `<name>.json`,
  as plugin-hostd's `<contractdir>/plugin-hostd/` holds `clap`, `grouping`, `history` and `lv2`, holds no domain of its
  own name (ruling %4 2026-11-24). A package-named domain's `info.x-owner` must
  be that package, or it is refused by name (`contract.manifest.mismatch`), and an item that the package's files and the
  domain both declare is `contract.item.duplicate`, as for any two files. A floor on that name is held to the
  domain's `info.version` when the domain is installed alone (`--domain` only, as plugin-db and plugin-hostd-protocol
  install theirs; ruling %4 2026-11-23, #190), and to the owner's manifest `version` when that owner's manifest is
  installed beside it (`--owner`, below): the manifest, where there is one, is the package's version.
- `info.x-stability` is `experimental` or `stable` and every document carries it; there is no default, a document without it is
  refused (`contract.manifest.invalid`).
- `info.x-requires` (optional) names the packages (or domains) the domain's words take terms from (`x-from`) and whose
  items its items refer to (a verb's `{ "ref": "HOST_REPLY_CODES.<code>" }` of another domain), as a data file's
  `requires` names them: a list of names in ascending order, each once, no version (`["plugin-db"]`; the devel wave 2026-11-24, no
  hand-kept floors). It is the `requires` every data file rebuilt from the domain carries (docs/render.md,
  `render --with-domain`). A domain that refers to nothing has no `info.x-requires`. A map (the floors of before
  the devel wave 2026-11-24, refused by name), an empty list, a name that is no package or domain name ([grammar.md](grammar.md), segments
  joined by `/`) and names out of order or twice are refused (`contract.manifest.invalid`, naming `x-requires`) by
  the build reader, the TypeScript runtime reader and the C loader alike. The names are held by the read of a
  contract directory (`contract.package.absent`, naming the package), for an installed domain and for one rebuilt
  with `--with-domain`; a runtime reader opens one domain and does not hold them.
- Packaging: a domain whose `info.x-requires` names a package ships in a package that depends on that package's
  contract package, with no typed version (a Debian `Depends:` and an RPM `Requires:`). The domain's owner holds it in its own
  packaging test (its packaging arm), as it holds its other dependencies; omx-contract does not read the owners'
  packaging.
- `components.schemas` holds the domain's shapes (JSON Schema 2020-12); the loader validates a domain document against
  the version it declares, so a domain evolves on its own line and a change in one domain touches no other domain's
  consumers, and needs no omx-contract release.
- omx-contract holds the document kind, the loader check and the renderers, and no domain it does not own; the renders
  of a domain are produced at its owner's build time (`render --package <domain>`, docs/render.md).
- There is no compatibility with the classic `<owner>/` layout below: it is migrated domain by domain (omx-contract's
  own `data/` into domains is a series of follow-up lanes) and then removed from this page. Until a domain is
  migrated, the sections below describe how its files are read.

## The layout

Owner ruling 2026-11-25 ("the contract directory has NO schema-major level"; package and schema both 0.M.m until
1.0): every owner package installs at `<contractdir>/<owner>/`, beside the domains at
`<contractdir>/<domain>/`. The `<contractdir>/<schema major>/<owner>/` level of before is gone: no reader looks for it,
no install writes it, and nothing reads both (no fallback, no alias, no dual install). The schema version is read
from the documents (a manifest's and a domain document's `x-omx-contract`, a data file's `$schema`), never from a
path.

```
<contractdir>/<package>/
    MANIFEST.json
    <file>.json ...            any depth; a kernel file sits under kernels/
```

- `contractdir` is a variable of `omx-contract.pc`: `pkg-config --variable=contractdir omx-contract`. It names the
  directory every owner package and every domain sits in, one level each; it has no `schema_major` beside it and a
  reader appends nothing to it.
- One directory per package. The owner is the path, two packages never ship one file, and a package's files leave
  with it.
- **One name, one directory.** An owner package and the domain of the same name (omx-clap's package and its `omx-clap`
  domain, plugin-db and plugin-db, plugin-hostd-protocol and plugin-hostd-protocol; and a package-named directory of
  nested domains, plugin-hostd's, #199) share `<contractdir>/<name>/`:

  ```
  <contractdir>/<name>/
      MANIFEST.json              the owner package: its manifest, the only file that marks a package
      <name>.json                the domain <name>: its document, the only file that marks a domain
      catalogs/<lang>.json       the domain's catalogs
      <file>.json ...            the owner's data files, each listed by MANIFEST.json
      <nested>/<nested>.json     a nested domain <name>/<nested>, with its own catalogs/
  ```

  The reader tells them apart by those two names alone: a directory holding `MANIFEST.json` is the package `<name>`,
  one holding `<name>.json` the domain `<name>`, one holding both is both, and a subdirectory holding its own
  `<sub>/<sub>.json` that the manifest does not list is a nested domain, no file of the package. The package's
  present files are checked against its manifest less those: the domain's document and catalogs and each nested
  domain's tree. Refused by name, nothing returned:
  - an owner data file named `<name>.json` (the manifest lists it): it would be the domain document's place
    (`contract.manifest.mismatch`, naming the file and the domain);
  - an owner data file under `catalogs/` beside a domain document: that is the domain's (`contract.manifest.mismatch`);
  - an owner data file under a nested domain's directory (`contract.manifest.mismatch`, naming the nested domain);
  - two owners in one directory: a manifest whose `package` is not the directory's name (`contract.manifest.invalid`),
    or a domain document beside a manifest whose `info.x-owner` is not that package (`contract.manifest.mismatch`):
    a domain named like a package is that package's;
  - a directory with neither `MANIFEST.json` nor `<name>.json` (`contract.manifest.absent`);
  - a directory named by a number (`3/`), the schema-major level of before: `contract.schema.major`, naming it; it is
    not read.
- `MANIFEST.json`, written at install, is the list of the package's files and their hashes:

  ```json
  { "package": "omx-dsp", "version": "0.25.0", "x-omx-contract": "0.23", "tree": "data",
    "files": { "kernels/eq.json": "<sha256 hex of the installed bytes>" } }
  ```

  A domain-only owner, a package whose contract is only domains (plugin-hostd-protocol's `plugin-hostd`, omx-clap's
  `host` and `omx-clap`), installs no data file: `install-contract-dir.sh --owner <package> <version> <contractdir>
  <domain>...` writes its manifest with `"files": {}` and `"domains"`, the domains at the top of the directory, each
  installed by its own `--domain` call, which names the same package. The reader refuses a listed domain that is not installed
  (`contract.manifest.mismatch`), and a manifest with no file and no `domains` (`contract.manifest.invalid`): a
  plain install of a directory with no data file is still refused.

  `domains` holds the domains at the top of the contract directory only. A package whose domains are all nested
  (plugin-hostd's `plugin-hostd/grouping` and `plugin-hostd/history`) names none: after they are installed it runs
  `install-contract-dir.sh --owner <package> <version> <contractdir>`, and its manifest says `"domains": []`. The
  installer writes that manifest, and the reader takes it, only where a nested domain of the package is installed;
  otherwise the reader refuses it (`contract.manifest.invalid`), as it refuses a manifest that lists a nested domain.

  `package` is the directory's name and `x-omx-contract` the format its files were installed for, `MAJOR.MINOR` of
  the schema beside the installer, the field and the rule of a domain document (above): a manifest without it is
  `contract.manifest.invalid`, one of another MAJOR than the reader's `contract.schema.major` (the manifest, its major
  and the reader's), as a file whose `$schema` names another major is. It replaces the `schemaMajor` of before, which
  a manifest no longer carries (refused as an unknown key). `version` is the package's own version,
  the one a `requires` floor is compared to. `tree` (optional) is the directory of the owner's source tree the
  files were installed from: a file's reported path is `<tree>/<file>`, the path in the tree that owns it, so the
  renders cite the same file whether they read the tree or the installed copy.
- A file name carries no version.
- `tools/install-contract-dir.sh [-x <rel>]... <package> <version> <from> <contractdir> [<tree>]` installs one package:
  it copies every `.json` under `<from>` to `<contractdir>/<package>/`, writes `$schema` in its installed form (below)
  and writes the manifest, `x-omx-contract` the `MAJOR.MINOR` of the `omx-contract.schema.json` installed beside the
  script (in a checkout, `schema/`). There is no schema-major argument: a third argument that is a number is refused as the
  signature of before (exit 2). A reinstall removes the files its previous manifest listed and the manifest, never a
  domain or a nested domain sharing the directory; it refuses (exit 1) a file it would install as `<package>.json`,
  under `catalogs/` beside a domain document, or into a nested domain's directory, and a directory whose domain
  document names another owner. It is plain shell and coreutils, so a release build runs no node. `make install`
  installs omx-contract's own `data/` as the package `omx-contract` with it.
- `tools/install-contract-dir.sh --domain <path>/contract.d/<domain> <contractdir> <package>` installs one domain: it
  copies the directory as it is, byte for byte, to `<contractdir>/<domain>/`: its document `<leaf>.json` and
  `catalogs/<lang>.json`, with no `$schema` rewrite and no manifest. `<package>` is the package whose build installs
  it (the rpm/deb that will own the path), and the document's `info.x-owner` must be that package: a domain shipped by
  a package that does not own it is refused, the file and both names given (exit 1; omx-contract#88). The install is
  where the binding is checked, because only the installing build knows which package will own the path; the reader
  reads a contract directory whatever installed it. The domain is the path after the last `contract.d/` component; a name whose
  segments are not a `name` of the grammar ([grammar.md](grammar.md)) is a usage error (exit 2). What the reader would refuse is refused (exit 1, the
  file named): no `<leaf>.json`, a document without `x-omx-contract` or of another MAJOR than the schema beside the
  script, any other file, a symlink, and a directory already holding the `MANIFEST.json` of
  another package than the document's owner. A subdirectory that holds its own `<its name>.json` is a
  nested domain: it is skipped, and installed by its own call (`formats/clap` beside `formats`); a reinstall replaces
  the domain's own document and catalogs and never a nested domain or an owner package's files beside them.
  A domain ships in its owner's `<pkg>-contract` subpackage (noarch rpm, deb `<pkg>-contract`); the spec's `%files`
  names `%{omx_contract_dir}/<domain>/`, and an owner package's `%{omx_contract_dir}/<owner>/`: one macro, the
  contract directory itself (packaging/macros.omx-contract.in, installed by omx-contract-devel); there is no
  `%{omx_contract_domain_dir}` and no `%{omx_contract_schema_major}` beside it, as `omx-contract.pc` has no
  `schema_major`. A package and a domain sharing a name share that `%files` line.

`$OMX_CONTRACT_PATH`, a `:` list of directories each standing where `contractdir` stands, replaces the pkg-config
lookup for a developer's checkout and for a test. A release build never sets it. When two of its directories hold
one package, the first one wins.

## The words of the schema

### `requires`: the packages a file refers to

```json
{ "$schema": "https://openmixer.org/schema/omx-contract/v0/omx-contract.schema.json",
  "requires": ["omx-dsp"] }
```

- The schema states the version of its vocabulary: `"x-omx-schema-version"`, the omx-contract release that last
  changed it. A new kind, unit, scale or field is a minor; removing or narrowing one is a major.
- `requires` names the packages (and domains) whose items the file refers to: a list in ascending order, each name
  once, no version. There are no hand-kept floors (the devel wave 2026-11-24): every file is read by the schema installed with the
  reader, beside the packages installed with it. A file that refers to nothing has no `requires`; an empty list and a
  map of floors (the form before the devel wave 2026-11-24, refused by name) are `contract.file.invalid`.
- An installed file's `$schema` is the URL above, whose `v<major>` is the schema major; it is the one place a data
  file states its major, and the reader refuses another major than its own by name (`contract.schema.major`). omx-contract's own files
  in `data/` keep their relative `$schema`; the install writes the URL in their place.

### `source`: provenance and connector

A file may carry one `source` for all its items, and an item (or a kernel control) its own, which takes the
file's place for that item.

| Field | Meaning |
|---|---|
| `from` | Provenance: where the value was read off code. A link, compared to the item's whole value, or a map from a field path of the value (`max`, `guitar.maxVoices`) to a link. |
| `impl` | Connector: the code that implements the item. A link or a list of links. |
| `at` | `<package>@<version>`: the links lie outside the owner's tree (a twin in another package). Absent: the owner's tree at the manifest's version. |

A link may also carry its own `at`, `{ "link": "<link>", "at": "<package>@<version>" }`, in place of the source's: an
`impl` in the owner's tree beside a `from` in the console's tree at the commit the value was imported from
(`"from": { "link": "<path in the console's tree>#<symbol>", "at": "openmixer@<commit>" }`), so the import's provenance is
the definition's `source.from` and no second record is kept. A `from` map's field may carry one too.

A link is `<path>#<symbol>[.<field>|[<key>]]...`, the path relative to the owner's root:
`include/omx-dsp/eq_design.h#OMX_EQ_LOWPASS_HANDOVER_Q_PEAK`, `include/omx-dsp/eq_design.h#enum omx_eq_kind`,
`src/omx_hrp_correct.c#omx_hrp_correct_plan`. A table control's link sits on its table, since the field is no item
of its own.

### `render`: an owner's own header

A file may say how the owner's own C headers and TypeScript module spell its items: each header's include path (its guard is
that path, docs/naming.md), licence project, banner, brief and sections, and the module's name. `render --target c|ts --package <owner>` writes
them; the tool names no item (docs/render.md).

The `strings` section (built in 3.22.0; designed in docs/units.md, "The render shape") renders a sheet whose values are strings: a
mapping from a level's own field to a standard word, the first being omx-clap's CLAP unit code to the standard unit
id. In a domain it is declared in the root `x-render`, as every header of a domain is, with the existing key
`"scope": "package"`, which gives it the package's string sheets; the sheet has its own `x-file` (no item carries an
`x-render` and the root form gains no key: coordinator ruling 2026-11-22, docs/units.md, "Where the section is
declared"):

```json
{ "header": "omx-clap/param_unit_ids.h", "project": "...", "banner": ["..."], "brief": "...",
  "scope": "package",
  "strings": { "comment": "...", "prefix": "OMX_CLAP_UNIT_", "table": "OMX_PARAM_UNIT_IDS" } }
```

The sheet is a flat sheet of strings (`$defs.sheetValue`: every field a non-empty string, none nested), as a domain
sheet with its own `x-file`, so `render --with-domain` rebuilds it. `scope: package` takes every string sheet of the
package.

### `checks`: a sum held under a bound

```json
{ "checks": [
    { "name": "eqBandBudget", "doc": "The operator's reserve and both planters fit the EQ's band maximum.",
      "sum": ["OPERATOR_EQ_BANDS_RESERVE", "FBS_DEFAULT_MAX_AUTO_BANDS", "HRP_DEFAULT_MAX_AUTO_BANDS"],
      "atMost": "EQ_MAX_BANDS" } ] }
```

A file may declare a relation between numbers that several packages state, which no one item can carry: `validate`
adds the numbers `sum` names and refuses (rule `check`, the check's `name`) a total above the number `atMost` names.
Each term is an item name, or an item and the path to one of its leaves (`EQ_BAND_COUNTS.channel.max`). A read that
lacks an item a check names cannot judge it and skips it (omx-dsp's own read never holds the console's FBS default);
the package that sees every term judges it. A term that resolves to anything but a finite number is refused. The
package that owns the relation declares it; the tool names none.

## A package's verbs

A host's verbs (the lines of mod-host's protocol a controller sends, the replies and refusals they answer, and what
each host owes them) are declared by the package that owns them: in an item of kind `verbs` in a file of its own
directory, `<contractdir>/<package>/`, as below, or in a words item of `x-kind` `verbs` of a domain it owns. The
protocol's verbs are the domain `plugin-hostd-protocol`, named after the package that owns it,
`contract.d/plugin-hostd-protocol/plugin-hostd-protocol.json` (sorting pass V16, ruled 2026-11-23, plugin-hostd-protocol#138):
PLUGIN_HOSTD_PROTOCOL_REPLY_CODES, PLUGIN_HOSTD_PROTOCOL_DAEMON_VERBS, PLUGIN_HOSTD_PROTOCOL_LIBRARY_VERBS and
PLUGIN_HOSTD_PROTOCOL_EXTENSIONS, every item starting with its domain's name. It does not share
`<contractdir>/plugin-hostd/` with plugin-hostd's package and nested domains. The hosts a verb's `implementedBy` names are omx-clap's
`HOSTING_VERB_HOSTS`, in its hosting data (V29). A package adds a verb by adding the file, the domain word or an entry
and installing it; omx-contract changes for none of it.

```json
{ "$schema": "../schema/omx-contract.schema.json",
  "OMX_CLAP_CORE_VERBS": { "kind": "verbs", "since": "0.20.0", "doc": "The verbs omx-clap-host answers by instance.",
    "verbs": {
      "paramInfo": {
        "verb": "param_info",
        "format": "param_info %i %s",
        "reply": "resp 0 <unit> <scale> <min> <max> <default> <step> <stable_symbol>",
        "codes": [{ "ref": "MOD_HOST_REPLY_CODES.paramSymbolInvalid" }],
        "implementedBy": { "plugin-hostd": "optional", "omx-clap-host": "optional", "mod-host": "unsupported" },
        "since": "0.20.0",
        "doc": "What a parameter's value means: its unit, its scale, and the symbol it keeps across hosts and versions." } } } }
```

| Field | Meaning |
|---|---|
| `verb` | The word as written on the wire, lower snake case. |
| `format` | The line as mod-host's `protocol_add_command` takes it: the verb, then `%i` (an integer), `%f` (a number) or `%s` (a word) per argument, and a last `...` for the words that may follow. Its first word is the verb. |
| `reply` | The reply as the protocol writes it: `resp 0`, `resp <count>`, or `resp 0` and its columns. |
| `codes` | The refusals it answers besides the reply, each `{ "ref": "<ITEM>.<name>" }` to a code of a `codes` item. A reply code is `reply.<group>.<reason>` and carries `resp`, the negative number of `resp <n>`. The codes of another package are named in `requires`, as any reference is. |
| `implementedBy` | What each host owes the verb, by a word of `HOSTING_VERB_HOSTS`, omx-clap's hosting words (`hosting/verb-hosts.json`, installed as `3/omx-clap/hosting/verb-hosts.json`: `plugin-hostd`, `omx-clap-host`, `mod-host`), read from the read only: a read with verbs and no such item is refused, `contract.verb.host-unknown`: `required` (answered as its grammar says), `optional` (answered or refused, never misread) or `unsupported` (refused on purpose). A host left out owes it nothing. A new host is a word added to `HOSTING_VERB_HOSTS`, an omx-clap minor; omx-contract ships no host list. |
| `since`, `doc` | The owner's release that first carried the verb, and one line of prose. |

`MOD_HOST_REPLY_CODES` is a codes item of the same package, `"paramSymbolInvalid": { "code":
"reply.mod-host.param-symbol-invalid", "resp": -103 }`. The fixture `test/fixtures/package-verbs/` declares four verbs
this way (track_info, remote_pages, param_info, chain) with the refusals they answer.

A verb has one owner: one word declared twice, by one package or two, is refused. The renders carry every verb of the
read: the C render writes `omx-contract/host_verbs.h` (and `render --package` the package's own,
`<package>/host_verbs.h`, docs/render.md) with `OMX_VERB_<VERB>` (the word), `OMX_VERB_<VERB>_FMT` (the format),
`OMX_VERB_<VERB>_REPLY`, `OMX_VERB_<VERB>_CODES_INIT` (the refusals' `resp`, in order) and the table
`<stem>_host_verbs()`, with `<stem>_host_verb_find()` and `<stem>_host_verb_level()`, which a host reads at run time; the ts
and json renders carry the item, every code resolved to its `code` and `resp`.

Adding the kind is a MINOR change of the schema (3.3.0), as any new kind is. For a verbs item `semver` judges: a verb
added, a refusal added, or a host given an optional verb it did not owe is MINOR; a verb removed, its word, format or
reply changed, a refusal removed, or any other move of what a host owes is MAJOR. A verb's hosts and controllers are no
consumer `DEVELOPMENT_PHASE` names, so a verb's removal is MAJOR in the development phase too.

## A package's role meanings

A declared panel names the role each control plays (omx-panel docs/panel-layout.md, "Meanings and roles"); a
descriptor names the meaning a control has. The package whose panels name the roles declares, in an item of kind
`roleMeanings` in a file of its own directory, the meaning each role plays; omx-contract carries the kind and holds
it, and declares no role.

```json
{ "$schema": "../schema/omx-contract.schema.json",
  "OMX_PLUGINS_ROLE_MEANINGS": { "kind": "roleMeanings", "since": "0.19.3",
    "doc": "The meaning each role of our panels plays.",
    "roles": {
      "mix": { "role": "mix", "meaning": "wetDryRatio" },
      "threshold": { "role": "threshold", "meaning": "threshold" },
      "bandType": { "role": "band_type", "meaning": "unknown" } } } }
```

| Field | Meaning |
|---|---|
| `role` | The role as a declared panel names it. |
| `meaning` | A meaning of the contract's closed list (`$defs/meaning`), or `unknown` for a role that plays none (a band's type, a model, an algorithm). |
| `doc` | Optional, one line of prose. |

Every role is a row of its own, the one whose name is a meaning too: a reader looks a role up and takes `unknown`
for a role no package declares, never its name. A role has one owner: one role declared twice, by one package or
two, is refused (`contract.role.duplicate`). A role added is MINOR; a role removed, or one that plays another
meaning, is MAJOR, since a control binds by its meaning. The fixture `test/fixtures/package-role-meanings/` declares
renamed roles, roles named as their meaning, and roles that play none.

## Reading the directory

`loadContractDir()` (`lib/contract-dir.mjs`) and the CLI's `--contract-dir <dir>` (or `--installed`, which looks it
up as step 1 says) read it in this order. A refusal of the directory or of a file (an unparseable file, a hash, a manifest, a `$schema`, a
duplicate, an unresolved reference) stops the read and nothing is returned; a bad ENTRY is not a refusal (step 3):

1. Find the directory: `--contract-dir`, else `$OMX_CONTRACT_PATH`, else pkg-config. A directory of `validate`,
   `fmt --check`, `render` and `links` alike; `fmt` never writes an installed one (`--installed`, or a directory
   holding a package's `MANIFEST.json`): a package's files are listed by hash. A tree of domain documents is written
   by `fmt --contract-dir <tree>`: a domain document is formatted by the same one rule as a data file (two-space indent,
   one key per line, keys in the order of `domain.schema.json`, a trailing newline), and the names of its schemas, the
   words of a `oneOf` (their order is their `x-code`) and the entries of an `x-from` keep the order the author gave them (the classic sort of a `terms` item's terms has no counterpart: a domain document
   has no `terms` item).
   A catalog is not rewritten by `fmt`.
2. Read every `<package>/MANIFEST.json` directly under the directory (a manifest of another `x-omx-contract` MAJOR
   than the reader's is refused), then every file it lists, checking each hash. A file on disk that the manifest does not list
   is refused too, less the domain document, catalogs and nested domains sharing the directory ("One name, one
   directory").
3. Check each file's `$schema` major and that its `requires` is a list of names (never a map of floors), then validate the file against the schema and the kernel-file shape. A plugin descriptor
   ([descriptors.md](descriptors.md)) of origin `scanned` is refused here; any other is held to the schema and then
   to its own rules, each refused by its own code. A descriptor declares no item.
   A bad entry never refuses the file: the item of a data file that breaks a rule, or the one code of a `codes` item
   that does, is dropped alone, the file's other entries are read, and the read returns `refusals`, `[{ file, entry,
   rule, message }]` (`entry` is the item, or `<item>.<code key>`). A consumer logs each by name and offers the operator to
   report it. A problem of the file itself (a hash the manifest does not list, not JSON, a `$schema` major, a shape, an
   unknown or misplaced word of the file, a descriptor) drops THAT file alone, named in `refusals` with `entry: '*'` and
   its code; the other files are still read (owner ruling 2026-12-06: bad data never refuses the console). The build
   tool (`render`, `validate` with `--contract-dir`) is a gate, and refuses by the first dropped entry carrying a code.
4. Merge into one namespace: one name, one declaration. A reference names an item of the same package, of
   omx-contract, or of a package the file's `requires` names. A duplicate item (the first declaration stands), an
   unresolved or undeclared reference, and a reference to an entry dropped here drop the entry of a plain item file
   alone, cascading (`rule` is the code, `contract.item.duplicate`, `contract.ref.unresolved`, `contract.ref.undeclared`);
   in a descriptor or a kernel file the file refuses.
5. Check every verb (above): one owner, a format that starts with its verb, known hosts, and codes that are codes. A
   code whose item no file declares was refused at step 4.
6. Check what the consumer needs (`--needs <package>@>=<x.y.z>`, repeatable).

The files are merged in the order of their reported paths, so omx-contract's own package reads in the order of
`data/` and every render of it is byte for byte the render of `data/`.

## The refusal codes

Each refusal is a code of `CONTRACT_CODES` (the `contract` domain, `contract.d/contract/contract.json`), printed first on its line and as `code` in
`--json`; the command exits 1. Exit 2 is usage or environment, never a pass. The domain is
the reader's own table and is read raw by the tool (`src/lib/codes.mts`: the reader cannot need itself to read its
codes). A word's `x-name` is its key, its `const` the code and its place from 0 the code's value minus one
(`omx-contract/codes.h`, rendered from it). It is installed in the directory as any domain is, and no whole-read render
(`omx-contract/vocabulary.h`, the json, ts, py and lv2 renders) carries it, from the installed tree or from `data/`: it is no declaration.

| Code | When |
|---|---|
| `contract.dir.absent` | No directory found, or the one named does not exist. |
| `contract.manifest.absent` | A package directory without `MANIFEST.json`. |
| `contract.manifest.invalid` | A manifest that is not JSON, lacks a field, or names another package than its directory; a domain document whose `$id`, `info.version`, `info.x-owner`, `info.x-stability` or `info.x-requires` is wrong. |
| `contract.manifest.mismatch` | A listed file missing, a file present but unlisted, or a hash that differs; an owner file in a domain's place (`<name>.json`, `catalogs/`, a nested domain), or a domain beside a manifest of another owner. |
| `contract.schema.major` | A file's `$schema` major or a manifest's or domain document's `x-omx-contract` MAJOR is not the reader's, `$schema` is not the installed form, or a directory is named by a number (the schema-major level of before 2026-11-25). |
| `contract.schema.too-old` | Not raised since the devel wave 2026-11-24 (no schema floor is read); kept so no later code moves. |
| `contract.schema.floor-absent` | Not raised since the devel wave 2026-11-24 (a file states no schema floor); kept so no later code moves. |
| `contract.file.not-json` | A file that does not parse. |
| `contract.file.invalid` | A schema or shape violation, an unknown key or word included. |
| `contract.item.duplicate` | Two files declare one name. |
| `contract.item.prefix` | An item of a domain that does not start with its domain's name (upper snake case, with its underscore), or that starts with the name of a longer domain of the read. |
| `contract.kernel.duplicate` | Two packages each install a file of one kernel (`kernels/<k>.json`): a kernel's controls are one file's, in its order. |
| `contract.ref.unresolved` | A reference names no item. |
| `contract.ref.undeclared` | A reference names an item of a package the file does not require. |
| `contract.verb.duplicate` | Two verbs items, of one package or two, declare one verb. |
| `contract.verb.format` | A verb's format does not start with its verb. |
| `contract.verb.host-unknown` | A verb's `implementedBy` names a host that is no word of `HOSTING_VERB_HOSTS`, or the read declares verbs and no `HOSTING_VERB_HOSTS`. |
| `contract.verb.code-unknown` | A verb's code names an item that is no codes item, or a name that item does not carry. |
| `contract.role.duplicate` | Two roleMeanings items, of one package or two, declare one role. |
| `contract.package.absent` | A package the consumer or a file requires is not installed. |
| `contract.package.too-old` | It is installed below the floor a consumer asks (`--needs`, `needs`); a file's `requires` holds no version. |
| `contract.requires.unresolved` | `translate --owner` of a tree whose files name a package in `requires` that neither `$OMX_CONTRACT_PATH` nor the installed directory holds (or holds below the floor): it names the requirement, the places looked and the `--installed` form (data-layout.md). |
| `contract.owner.codes-unlocated` | `translate --owner` of a tree whose catalogs hold keys and whose declared code locations (`data/`, `schema/codes.json`) hold no code or word. |
| `contract.origin.misplaced` | A `scanned` plugin descriptor ([descriptors.md](descriptors.md)): a scan is never read as a declaration. |
| `contract.source.absent` | A link's path does not exist. |
| `contract.source.symbol-absent` | The path holds no definition of the link's symbol. |
| `contract.source.ambiguous` | The path defines the symbol twice. |
| `contract.source.differs` | The value at `from` is not the declared value. |
| `contract.source.unevaluable` | A `from` link whose value the tool cannot read (a selector into a table, a definition that is not a number, a string or an enum). |
| `contract.source.unread` | An `impl` link whose definition does not name the item. |
| `contract.source.none` | With `--require-impl`: an item with no `impl` link. |
| `contract.item.unknown` | A domain function of the C loader ([runtime-data.md](runtime-data.md)) was asked for an item the domain does not declare. |
| `contract.word.unknown` | The same, for a word or a range name the item does not declare. |
| `contract.index.range` | The same, for an index at or past the item's word count. |
| `contract.catalog.invalid` | A domain's catalog a runtime reader (the C loader, `openDomainAt`) or the build cannot read: not a regular file named by a language tag, not JSON, no `messages` object, a `lang` that is not its file name, an entry without a text, or a key twice. |

A plugin descriptor's own rules carry the `contract.descriptor.*` codes listed in [descriptors.md](descriptors.md).

A level readout's measurement word carries the `contract.readout.*` codes, which no reader of this package raises: a
consumer that checks its own declaration of a level series raises them (`test/fixtures/codes-raised-elsewhere.json`
names each raiser).

| Code | When |
|---|---|
| `contract.readout.measurement-unknown` | A level readout's measurement word is not one of the closed list the consumer read; the detail names the list. |
| `contract.readout.measurement-not-level` | A measurement word on a readout that is not a level: undeclared, a unit other than `dBFS` or `LUFS`, or a writable control. |
| `contract.readout.measurement-missing` | A level readout that states no measurement word. |

## `links --check`

```
omx-contract links --check [--root <owner tree>] [--data <dir> | --contract-dir <dir> --package <name>] [--require-impl]
```

Run by the owner's CI over its own tree; a consumer never resolves links. For every item, the effective `source`:

- every `impl` link: its path exists under the root, it defines its symbol once, and that definition (the line of
  a `#define`, the body of a function or enum, the statement of a declaration) names the item, as its name, its C
  spelling `OMX_<NAME>` or one of that spelling's derived names, or any other C name the render spells for it: a
  `_LIMITS` table's `OMX_<PREFIX>_<FIELD>_MIN` (`GATE_LIMITS` is read as `OMX_GATE_RATIO_MIN`), a declared scalar's macro, and the names a file's `render` word gives its
  items (`CLAP_HOST_<FIELD>`, `CLAP_HOST_CODE_<NAME>`; a field the word omits is no name of the item). An `impl` that is also the item's whole-value
  `from` link is the twin that holds the value, and its equality is what names it;
- every `from` link: the value it defines equals the declared value. A `#define` of a number or a string, a TS or
  JS `const` of a number or a string, and an `enum` (its enumerators in order, read without their common prefix,
  against a set's ids or a list's values, case and underscores aside) are read; anything else is
  `contract.source.unevaluable`.

Links with `at` lie in another package's tree; they are reported as unchecked unless `--at <package>=<dir>` names
that tree.

## What omx-contract owns: the ownership gate

omx-contract keeps only the schema kinds, the loader check, the renderers and its own codes; every other vocabulary
lives with the package that owns it (omx-contract#81 lists the moves). The rule was remembered and broke twice; it is
now a check, `make ownership` (`tools/check-ownership.mjs`), run by ci.yml and by `test/ownership.test.mjs`.

- **Items.** The check reads `data/` through the loader (`src/lib/data.mts`, so a kernel file's items count as the
  renders see them) plus the `contract` domain's CONTRACT_CODES, and it scans every `enum` of `schema/omx-contract.schema.json`
  and `shapes/travel.schema.json`, each named `<file>#<json pointer>`. A side file's fields (`scale-vectors.json`)
  and a file-level key (`$schema`, `render`) are not items.
- **Lists.** `ownership/owned.txt` names the items omx-contract owns (`CONTRACT_CODES`, the parameter scales, the
  formats data, the schema's own enums); `ownership/moving-out.txt` names the items #81 moves to their owner. A line
  is a name, once; a duplicate or a junk line is red. An item in neither list is red; a listed item `data/` no longer
  declares is red (a moved item leaves its line in the same change).
- **Words.** `ownership/words.json` holds each item's word set (the keys of its `words`, `codes`, `terms`, `value`,
  or its `ids`/`values`; an enum's members). A word in the data the file lacks is red, named with its item: a word
  added inside an existing item is as much a new vocabulary as a new item. A word the data lost is red too, so the
  file is always the data. `node tools/check-ownership.mjs --update` rewrites it; the diff is the review.
- **Only out, never back.** Against the base (`OWNERSHIP_BASE`, origin/main) a name added to `moving-out.txt`, a word
  added to a moving-out item in `words.json`, and a name that stood on `moving-out.txt` at the base and now stands on
  `owned.txt` are red.
- **A ruled growth.** `ownership/grow-exceptions.txt` (`<item> | <word> <word>... | <ruling>`) lets a moving-out item
  grow by the words a ruling names, and the gate holds the whole of what rulings allowed (`GROW_RULED`,
  tools/check-ownership.mjs). It is empty today: the one ruled growth went with its item when the item moved out, so
  no moving-out item may grow. A word or an item beyond it, an entry with no ruling text and an entry for an item no
  longer on `moving-out.txt` are red: once the item has moved, the file is empty.
- **The base.** `make ownership` fetches it first, and a base git cannot read (the fetch failed, the ref is absent)
  is a refusal by name, exit 2, never a pass. The one tolerated base is a commit that predates the gate (no
  `tools/check-ownership.mjs` in it): the gate's own first change. Once that change is the base, a base without the
  lists is a refusal too, so there is no permanent bypass.
- **One owner per word item (W5).** A domain item never declares another domain's words again. The
  check reads every domain document of `contract.d/` (this tree's, or another tree's with `--domains <contract.d>`)
  and refuses, by item and file, a words item that restates an item of another domain: every one of its words carries
  an `x-from` naming one and the same words item of a domain other than the document's own `$id`, or its description
  says it is `the words of <owner>'s <ITEM>` with an owner other than its own `info.x-owner`. A word taken from a word
  (format ruling (a), 2026-11-20) stays allowed: an item that takes some of its words from elsewhere, or takes them
  from items of its own domain (`PARAM_UNITS_CLAP_ENCODED` of `PARAM_UNITS`), is its own vocabulary. A consumer of
  another domain's item reads that domain (it is installed first, `info.x-requires`), never a copy of it in its own.
  `--domains` runs this rule alone: the lists above are omx-contract's own.
- Exit 0 clean; 1 a finding; 2 the check could not run. Every message names a path relative to the repository.
