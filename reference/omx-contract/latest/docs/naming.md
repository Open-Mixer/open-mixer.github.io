# The naming standard

Status: RULED by the owner 2026-11-28 ("I want a standard way to be decided; omx-contract is the base of all"), refined
2026-12-12; rule 1's one exception removed 2026-12-14 ("the rule without exceptions": omx-contract's headers sit under
`include/omx-contract/` like every module's, below).
The table is `naming/modules.json`; `omx-contract check-names <repo dir>` holds a tree to it, and
`omx-contract migrate-names [--check] <repo dir>` applies its renames (below, "Migrating").

Every package that installs C headers, a pkg-config file or a contract directory is one **module**, named like its
package. The names it installs follow from that one name, so a consumer never has to learn a second spelling.

| Module | Repository | Include directory | pkg-config | Contract directories |
|---|---|---|---|---|
| omx-contract (the base) | omx-contract | omx-contract/ | omx-contract, omx-contract-domain | omx-contract, contract, param |
| omx-dsp | omx-dsp | omx-dsp/ | omx-dsp, omx-dsp-contracts, omx-dsp-tsan | omx-dsp |
| omx-clap | omx-clap | omx-clap/ | omx-clap, omx-clap-lv2 | omx-clap, clap, hosting, omx-clap-scale, omx-param-contract, scan |
| omx-panel | omx-panel | omx-panel/ | omx-panel-render, omx-panel-ui, omx-panel-window, omx-panel-db | panel, gestures |
| omx-plugins | omx-plugins | omx-plugins/ | omx-plugins | omx-plugins, omx-plugin-labels |
| plugin-db | plugin-db | plugin-db/ | plugin-db | plugin-db, format, lv2, plugin-feature |
| plugin-qualification-db (the qualification db) | plugin-qualification-db | plugin-qualification-db/ | plugin-qualification-db | none |
| plugin-hostd | plugin-hostd | plugin-hostd/ | plugin-hostd | plugin-hostd, machine, qualification |
| plugin-hostd-protocol | plugin-hostd-protocol | plugin-hostd-protocol/ | plugin-hostd-protocol | plugin-hostd-protocol, estimate, host, hosting-verb, pin, probe |
| plugin-qualification (the tool; its commands stay plugin-qualify, plugin-qualify-sync) | plugin-qualification | none | none | qualify |
| diginet (C library) | libdiginet | diginet/ | diginet, diginet-transport, diginet-emu | none |
| mackie (C library) | libmackie | mackie/ | mackie | none |
| surface (C library) | libsurface | surface/ | surface, surface-diginet, surface-mackie | none |
| mod-host | mod-host | mod-host/ | mod-host-protocol | none |
| openmixer | openmixer | none | none | openmixer |

## The rules

1. **Headers.** Every module installs its headers only under `include/<module>/`, a directory no other package
   installs into, and every `#include` spells that directory: `<omx-dsp/biquad.h>`, never `"biquad.h"` from another
   tree. There is no exception: the base, omx-contract, installs `<omx-contract/numbers.h>`, `<omx-contract/domain.h>`,
   `<omx-contract/vocabulary.h>`, `<omx-contract/codes.h>` like any module (owner 2026-12-14), so one name is its
   include directory, its pkg-config name and its package. No module installs into the include root. In the source tree
   the installed headers sit the same way, under an `include/<module>/` (a subproject may hold its own,
   `store/include/omx-panel/`).
2. **No repeated word.** No word of a header's include path appears twice. The directory already says whose the file
   is, so the file name says only what it holds: omx-dsp's PRE/POST laws are `<omx-dsp/laws.h>`, never
   `<omx-dsp/omx_dsp_laws.h>` or `<omx-dsp/omx_contract.h>`. A plural and its singular are one word
   (`<omx-plugins/plugin_param.h>` repeats), and a word spelling two of the path's words run together repeats them
   (`<omx-dsp/omxdsp.h>`). The base is held the same way: `<omx-contract/codes.h>`, never
   `<omx-contract/omx_contract_codes.h>`.
3. **Include guards.** The guard is the include path, uppercased, every character that is not a letter or a digit an
   underscore: `<omx-contract/numbers.h>` is `OMX_CONTRACT_NUMBERS_H`, `<omx-dsp/laws.h>` is `OMX_DSP_LAWS_H`,
   `<plugin-hostd-protocol/verbs.h>` is `PLUGIN_HOSTD_PROTOCOL_VERBS_H`. A generated header gets it from
   omx-contract's renderers, which derive it from the path they write; no data file names a guard. `#pragma once` is
   not a guard of this standard. Two modules can no longer collide on a guard: before the standard omx-dsp's
   `omxdsp/omx_contract.h` and omx-contract's own numbers header were both `OMX_CONTRACT_H`.
4. **pkg-config.** A module installs `<module>.pc`, and a sub-library `<module>-<part>.pc` (`omx-dsp-tsan.pc`,
   `omx-contract-domain.pc`), each registered to the module in the table. A shared library is `lib<module>[-<part>]`
   (`libomx-dsp-view.so.0`, `libomx-contract-domain.so.0`) when the table renames it (rule 11); a library file no row
   renames (`libomxdsp.a`) keeps the ABI's name.
5. **Contract directories.** Every `<contractdir>/<dir>/` is registered to exactly one module in the table: the
   package's own manifest directory and each domain it owns.
6. **A renamed package carries its upgrade path, for one release.** The table's `renames` names each package the
   standard renamed; the new package's rpm stanza declares `Obsoletes: <old> < %{version}-%{release}` and
   `Provides: <old> = %{version}-%{release}`, its deb stanza `Replaces: <old> (<< ${binary:Version})` and
   `Breaks: <old> (<< ${binary:Version})`, each with a comment that it goes in the next release (and the entry with it).
   A pc-only rename needs none. A renamed tool (rule 10) keeps no alias: its entry says `provides: false`, so the rpm
   stanza declares `Obsoletes` only, the deb stanza `Replaces` and `Breaks`, and neither provides the old name, which
   `check-names` refuses. The renamed library packages (libomx-domain, libomx-domain-devel, libomx-domain0 and
   libomx-domain-dev to libomx-contract-domain*, libomxdsp-view0 to libomx-dsp-view0) carry the whole upgrade path; the
   tool packages omx-rt-gate and omx-rta-read, renamed omx-dsp-rt-gate and omx-dsp-rta-read, carry `Obsoletes` only. The renames of this wave (owner 2026-11-28): the two sqlite stores speak one word,
   db (`lib<X>-db0`/`-dev`, pc `<X>-db`, command `<X>-db`, `<X>-db-write`, `<X>-db-schema`, the base layer
   `<X>-db-base`; the sqlite file names stay): omx-panel-store -> omx-panel-db, omx-panel-store-devel ->
   omx-panel-db-devel, libomx-panel-store0/-dev -> libomx-panel-db0/-dev (the library libomx-panel-db.so.0),
   omx-panel-descriptions -> omx-panel-db-base, `<omx-panel/store.h>` -> `<omx-panel/db.h>`;
   plugin-qualification-records -> plugin-qualification-db-base; and plugin-qualify -> plugin-qualification
   (with its language packs, and npm @openmixer/plugin-qualify -> @openmixer/plugin-qualification).
7. **A shared C library.** A module marked `library` is its library's name without `lib` (diginet, mackie, surface)
   and drives `include/<module>/` and `<module>.pc`; its packages keep the distribution's library naming and are never
   renamed: deb `lib<module>[-<part>]<soversion>` and `lib<module>[-<part>]-dev`, rpm `lib<module>[-<part>]` and
   `lib<module>[-<part>]-devel`, and the repository's other packages `<module>-<what>` (diginet-tools, surface-c24).
   The repository may keep its `lib<module>` name.
8. **No shared parent directory.** A module's headers stay `<module>/file.h`, never under a parent the modules share
   (`<omx/dsp/laws.h>`, `<omx/clap/host.h>`). The include directory is the one place a package owns whole: its files list
   names `include/<module>/` and nothing else installs there, so removing the package removes the directory and two
   packages never split one. A shared `omx/` would belong to every module and to none, the package manager would count
   its owners, and a consumer would gain a word that says nothing the module's name does not (rule 2).
9. **File names use underscores.** The words of a header or source file name are joined by underscores
   (`<plugin-hostd-protocol/backend.h>`, `host_curve.c`); the hyphen belongs to a module, package or command name. The
   include path then reads as the module, then what the file holds, and its guard (rule 3) stays one spelling. A file
   named after a command or a package (a man page, a spec, a debhelper file) spells that name. `check-names` refuses
   an installed header whose file name holds a hyphen (`naming.header.underscore`), and the table a header row that
   would install one.
10. **Tools are `<module>-<what>`.** A tool's package and its command are one name, the module's then what it does:
    `omx-dsp-rt-gate`, `omx-dsp-rta-read`, `omx-clap-host`. A renamed tool keeps no alias: no second command, no package
    named the old way.
11. **Repositories carry the module name.** A module's repository is named like the module (omx-clap,
    plugin-qualification, plugin-qualification-db); a shared C library's may keep `lib<module>` (rule 7). The source
    package is the module's name too (omx-clap's spec and debian/control), and the binary packages it builds keep theirs
    (the tool omx-clap-host). `check-names` refuses a table row whose repository is named otherwise.

## The checker

`omx-contract check-names <repo dir> [--module <m>] [--installed <includedir>] [--table <modules.json>]` reads the
tree's tracked files: every header under an `include/` segment (test, fixture, vendor and fuzz trees left out), every
`*.pc` and `*.pc.in`, every `contract.d/<dir>/`, and the include, pkgconfig and contract-directory paths the RPM spec's
`%files` sections and the Debian `.install` files install. The module is `--module`, else the table row whose repository
is the tree's origin (or its directory). `--installed` holds a staged include root (a `DESTDIR` after `make install`)
to the same rules, which reaches the headers a build generates. Each name off the rule is one line,
`<file>: <rule>: <message>`, the rules `naming.header.place`, `naming.header.word`, `naming.header.guard`, `naming.header.underscore`, `naming.pc`,
`naming.contract-dir`, `naming.package-rename`, `naming.package` and `naming.table`, then the count per rule; exit 1 names them, 0 is a pass, 2 a usage error.
A tree that still spells a name a `repo`, `libs`, `tools` or `source` row renames (below) is refused by `naming.repo`,
`naming.library`, `naming.tool` or `naming.source`, one line per rename `migrate-names` would make there.

## Before the standard (red first, 2026-11-28)

`check-names` over each repository's `origin/devel` (omx-contract at `lane/omx-contract-h`, 69df906), the names off
the rule per repository and rule (place / word / guard / pc / contract-dir):

| Repository | place | word | guard | pc | contract-dir |
|---|---|---|---|---|---|
| omx-contract | 18 | 0 | 7 | 3 | 0 |
| omx-dsp | 135 | 5 | 133 | 4 | 0 |
| omx-clap-core | 4 | 0 | 0 | 0 | 0 |
| omx-panel | 12 | 1 | 2 | 0 | 0 |
| omx-plugins | 11 | 0 | 0 | 3 | 0 |
| plugin-db | 0 | 5 | 4 | 0 | 0 |
| plugin-db-qualification | 0 | 0 | 0 | 0 | 0 |
| plugin-hostd | 0 | 1 | 2 | 0 | 0 |
| plugin-hostd-protocol | 15 | 2 | 5 | 0 | 0 |
| libdiginet | 0 | 6 | 10 | 9 | 0 |
| openmixer | 0 | 0 | 0 | 0 | 1 |
| plugin-qualify | 0 | 0 | 0 | 0 | 0 |

The tracked-file scan undercounts two trees whose installed headers sit outside `include/`: omx-clap-core installs
19 headers from `src/` and `lv2/` (into two directories, `omx-clap-host/` and `omx-clap-lv2/`, one of them,
`abi_guard.h`, into both), and omx-plugins installs every plugin's `plugins/<p>/*.h` and `generated/*.h` flat into
`omx-plugins/`. Both move under `include/<module>/` with the standard. openmixer's one red is its Debian install
naming `contract.d/3/`, the schema-major level the contract directory dropped (omx-contract 0.23.0).

libmackie, libsurface and mod-host joined the table on the owner's word (2026-11-28): mackie/mackie.h ->
mackie/protocol.h, mackie_codec.h -> codec.h, libmackie.pc -> mackie.pc; surface/surface.h -> surface/device.h,
surface_diginet.h -> diginet.h, surface_diginet_keys.h -> diginet_keys.h, surface_mackie.h -> mackie.h,
libsurface*.pc -> surface*.pc; mod-host's installed headers move from src/ to include/mod-host/ (host-backend.h ->
backend.h, host-dispatch.h -> dispatch.h, host-errors.h -> errors.h, host-scenario.h -> scenario.h, mod-host.h ->
commands.h; protocol.h, socket.h, utils.h keep their names), mod-host-protocol.pc's Cflags -I${includedir}.
The repositories plugin-qualify and plugin-db-qualification become plugin-qualification and plugin-qualification-db
on GitHub (the owner's rename); every reference inside the trees already says the new names.

## Migrating (migrate-names, omx-contract#290)

The renames are data too, in the same table: each module's `migrate` row names its header moves (`from` -> `to`,
the include path `is` and any older spelling `was` a consumer used), its pc files (`was` -> `is`), a directory renamed
whole (`dirs`; `omxcontract` becomes `omx-contract`, never the include root, which `migrate-names` refuses), other
files, and words (a repository, an npm package, a command; a `stem` renames the names it starts too:
`omx-panel-store-devel`, `libomx-panel-store0`). The renamed packages are the `renames` above. `keep` names the files
no migration edits: history, the standard's own record of the old names, and a file whose job is to spell one (omx-dsp's rt-gate ABI table and its sabotage name the C ABI `omxdsp`, its `omxdsp_` symbols, which no rename touches; omx-panel's typed-floor sabotage spells `omx-panel-store`). After the rename, `migrate-names` refuses (`old-name`, exit 1, in both modes) while an old include guard, pkg-config name, library or directory still matches as a token, a regex-escaped spelling (`OMXDSP\_FASTMATH\_H`) included, in `tools/`, `test/` or `tests/`: a sed or grep pattern is not a rewrite it can make. A file under `keep` is the listed intended reference (omx-contract#12). `migrate-names` derives the rest from the
rules: every installed header's guard from its path (rule 3), Cflags at the include root (rule 1), the upgrade path of
each renamed package (rule 6), a whole old directory in a packaging line as the headers it held, and the source package
name in debian/changelog's entries.

Four row kinds rename what is not a header, a pc file or a word:

- `repo` (`was` -> `is`, the module's `repo`): a tree still called `was` is the module; every tree's references to the
  repository change, under a forge of the table's `forges` (`Open-Mixer/<repo>`, `git.openmixer.org/<repo>`, a URL) and
  as an issue reference (`<repo>#12`), never a longer name that starts with it (a helper `<repo>.sh`, a library).
- `libs` (`lib<old>` -> `lib<module>[-<part>]`): the library everywhere, its files (`.so.0`, `.a`), its packages (`0`,
  `-dev`, `-devel`) and its link flag (`-l<name>`), after the pkg-config names, so a pc name of the same spelling is the pc
  row's; in the module's own tree the files named after it move (`abi/<lib>.abi`, `debian/<lib>0.install`).
- `tools` (`was` -> `<module>-<what>`): the package and the command together, everywhere, a debhelper option's
  (`-p<pkg>`, `-N<pkg>`) too; in the module's own tree every path segment named after it moves. No alias is written.
- `source` (`was` -> the module's name), in the module's own tree: the spec's `Name` and the spec file, debian/control's
  `Source` and debian/changelog's entries. Every binary package keeps its name: the main package's stanza becomes
  `%package -n <was>` (with the preamble's Summary and the main package's own tags, each with its comment), a relative
  subpackage `-n <was>-<sub>`, `%{name}` the old name it spelled. A main package's tag inside a preamble conditional is
  named as a conflict, to move by hand.

The rows of the naming review: repositories omx-clap-core -> omx-clap, plugin-qualify -> plugin-qualification,
plugin-db-qualification -> plugin-qualification-db (the `lib*` repositories stay); libraries libomxdsp-view ->
libomx-dsp-view (with its version script, `door/omxdsp-view.map` -> `door/omx-dsp-view.map`) and libomx-domain, library
and packages, -> libomx-contract-domain; omx-clap's source package omx-clap-host -> omx-clap, omx-clap-host staying the
tool's package; omx-dsp's tools omx-rt-gate -> omx-dsp-rt-gate and omx-rta-read -> omx-dsp-rta-read; and
plugin-hostd-protocol's headers `host-{backend,dispatch,errors,scenario}.h` and `host_verbs.h` ->
`<plugin-hostd-protocol/{backend,dispatch,errors,scenario,verbs}.h>`, its `mod-host.h` `<plugin-hostd-protocol/mod_host.h>`.

One pass, `git mv` and then one alternation over each text file, so nothing written is read again; the table is refused
(exit 2, nothing written) when a name a migration writes contains one it replaces, or when one old spelling belongs to
two modules, so a second run changes nothing. A tree that is no module of the table (plugin-hostd-full) is a consumer:
it renames what it spells of the others.

A rewrite never changes a token's syntax class. In code (C, JavaScript, TypeScript, Python) a bare identifier is never
made a name that is not one (an object key `omxdsp` stays: the string `'omxdsp'` beside it is renamed); a regex-escaped
form (`omxcontract\/`) is never edited. Each is listed as `hand`, by `--check` and by a run alike, and is no rename left. A quoted include the tree holds no file of
is found on the include path, so it is renamed as an angle include is; a whole include directory in a packaging line
stays whole when every header it held stays under it; a path segment (`../libdiginet`) is never a pkg-config name, and
a shell list named for pc files (`for pc in ...`) is one. A subpackage renamed to the spec's Name (`omx-clap-libs` ->
`omx-clap`) becomes its main package: its tags join the preamble and its sections lose `-n`. A path built in pieces
(`os.path.join(ROOT, "include", "plugin-hostd", "protocol.h")`) is never edited piece by piece: when the pieces joined
name an old spelling it is listed as `hand`. A repository named before a path in it (`omx-clap-core:lv2/core/x.h`)
follows its row. A whole include directory whose headers move out of it is listed header by header, the headers no
row moves by the names they kept.

Dry run, 2026-12-01, over each repository's `origin/devel` (`--check`, the renames it would make), and over the base
each `lane/naming-standard` branch was cut from, migrated and compared with that branch: after the migration every
tree passes `check-names` and a second `--check` finds nothing. "Differ" counts the files whose bytes are not the hand
branch's; read by sampling, they are the branches' hand edits beyond renaming (render and schema changes in
omx-contract, generated guards in omx-plugins, reworded prose) and names the hand pass missed (openmixer's
`<host-errors.h>`, prose `omxdsp/` paths), never a name the tool left off the standard.

| Repository | renames on devel | move | include | name | pc | guard | package + upgrade path | differ from the hand branch |
|---|---|---|---|---|---|---|---|---|
| omx-contract | 311 | 11 | 136 | 141 | 22 | 1 | 0 | 80 |
| omx-dsp | 2674 | 134 | 1104 | 1241 | 63 | 132 | 0 | 21 |
| libdiginet | 333 | 9 | 77 | 210 | 29 | 8 | 0 | 18 |
| libmackie | 150 | 3 | 22 | 110 | 14 | 1 | 0 | 11 |
| mod-host | 81 | 8 | 49 | 15 | 1 | 8 | 0 | 6 |
| plugin-hostd-protocol | 403 | 15 | 122 | 248 | 5 | 13 | 0 | 31 |
| plugin-db | 242 | 5 | 43 | 188 | 4 | 2 | 0 | 22 |
| omx-panel | 596 | 12 | 71 | 476 | 29 | 1 | 7 | 17 |
| omx-clap-core | 538 | 19 | 217 | 274 | 18 | 10 | 0 | 23 |
| libsurface | 256 | 7 | 47 | 147 | 54 | 1 | 0 | 16 |
| plugin-db-qualification | 134 | 2 | 1 | 114 | 12 | 0 | 5 | 11 |
| plugin-hostd | 239 | 2 | 160 | 53 | 23 | 1 | 0 | 9 |
| omx-plugins | 1919 | 85 | 825 | 810 | 188 | 11 | 0 | 173 |
| plugin-qualify | 188 | 18 | 34 | 87 | 7 | 0 | 42 | 21 |
| plugin-hostd-full | 11 | 0 | 0 | 9 | 0 | 0 | 2 | 4 |
| openmixer | 1077 | 0 | 593 | 307 | 173 | 0 | 4 | 105 |

## The rule without exceptions (owner 2026-12-14, omx-contract 0.29.0)

Until 0.28.0 rule 1 had one exception: the base installed its headers straight into the include root. The owner
removed it: omx-contract's headers sit under `include/omx-contract/`, in the source tree and installed, and every
`#include` spells that directory. Rule 2 drops the words the directory already says:

| 0.28.0 (and `omxcontract/` before the standard) | 0.29.0 |
|---|---|
| `<omx_contract.h>` | `<omx-contract/numbers.h>` |
| `<omx_contract_codes.h>` | `<omx-contract/codes.h>` |
| `<omx_domain.h>` | `<omx-contract/domain.h>` |
| `<omx_check.h>` | `<omx-contract/check.h>` |
| `<omx_vocabulary.h>` | `<omx-contract/vocabulary.h>` |
| `<omx_json_write.h>` | `<omx-contract/json_write.h>` |
| `<omx_resource_hints.h>` | `<omx-contract/resource_hints.h>`, `<plugin-hostd-protocol/resource_hints.h>` since W12 |
| `<omx_travel_shape.h>` | `<omx-contract/travel_shape.h>` |
| `<omx_host_verbs.h>` (a whole read's verbs render) | `<omx-contract/host_verbs.h>` |

`omx_contract.h` was never an umbrella (it includes none of the others): it holds the numbers of the contract, every
declared limit, scalar, list and set and the declared rates, so it is named for what it holds, as omx-dsp's
`omx_contract.h` became `<omx-dsp/laws.h>` and libmackie's `mackie.h` `<mackie/protocol.h>`. `numbers` rather than
`limits`: a consumer that still passes `-I<includedir>/omx-contract` would find a `limits.h` there before the C
library's `<limits.h>`. Each guard is the path (rule 3), `OMX_CONTRACT_NUMBERS_H` and so on, written by the renderers
for the generated headers.

The table's `base` key is gone with the exception, and `check-names` refuses it (`naming.table`): no module installs
into the include root, so no key can buy that. omx-contract stays the base of the modules in the other sense, the one
every other builds on (it lands first in a wave, below); that needs no key. `migrate-names` refuses a header row that
installs at the root and a `dirs` row whose new name is the root. The omx-contract `migrate` rows move a consumer
straight from both old forms, the root names 0.28.0 shipped and the `omxcontract/` spellings, to the new paths
(`omx-contract migrate-names <consumer tree>`); the old `omxcontract/` directory becomes `omx-contract/` as a whole.
The packaging follows: the -devel `%files` glob is `%{_includedir}/omx-contract/*.h` (with the directory), the Debian
`.install` lines `usr/include/omx-contract/<file>.h`, and the pc files keep `Cflags: -I${includedir}`.

## Landing (one devel wave, inside out)

The wave's first line is migrate-names itself; each repository's line is then re-made from devel by it (and the hand
edits of its `lane/naming-standard` branch that are not renames, carried over), rather than rebased by hand.

Every move changes what a consumer spells, and no old name stays behind (no forwarding header, no alias), so the
modules land in one devel wave, each after the layers it builds on: omx-contract, omx-dsp, plugin-hostd-protocol,
plugin-db, omx-panel, omx-clap (omx-clap-core), plugin-qualification-db (plugin-db-qualification), plugin-hostd,
omx-plugins, plugin-qualify, openmixer; diginet (libdiginet) and its consumer libsurface beside them. omx-contract and
omx-dsp land together: omx-dsp's old `omxdsp/omx_contract.h` and the base's `<omx_contract.h>` shared the guard
`OMX_CONTRACT_H`, so a new base beside an old omx-dsp drops one of the two headers without a word.

Each module whose installed names change raises its version as an incompatible change: omx-contract (its headers
leave omxcontract/, the loader's pc is omx-contract-domain, and the schema drops the renderHeader `guard` word, a
MAJOR schema change), omx-dsp, plugin-hostd-protocol, plugin-db, omx-panel, omx-clap, plugin-hostd, omx-plugins and
diginet. plugin-qualification-db, plugin-qualify, libsurface and openmixer change only what they ask of the others.
