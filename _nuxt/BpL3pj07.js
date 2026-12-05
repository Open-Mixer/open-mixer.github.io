var e=`omx-formats`,t=`83e47e69f1dbd78b6423b9d272119b6387a68efc`,n=[{slug:``,src:`README.md`,title:`omx-formats`,source:`https://github.com/Open-Mixer/omx-formats/blob/83e47e69f1dbd78b6423b9d272119b6387a68efc/README.md`,toc:[{id:`where-everything-went`,title:`Where everything went`},{id:`what-it-was`,title:`What it was`},{id:`layout`,title:`Layout`},{id:`status-never-released-folded-and-to-be-archived`,title:`Status: never released; folded and to be archived`},{id:`work-on-it`,title:`Work on it`}],html:`<h1 id="omx-formats">omx-formats</h1>
<p><strong>Folded, to be archived (owner ruling Q9, 2026-11-20).</strong> omx-formats is not the format level: each format's terms
live with the owner of that format's level, which maps them to the standard words of omx-contract. The LV2 terms and
the words every format's terms use are plugin-db's, the CLAP terms are omx-clap-core's. Nothing here was ever released,
and no repository reads it. The table below gives every module, item and file its new home; the repository is archived
after the owners' pull requests land (O5), and nothing new is written here.</p>
<h2 id="where-everything-went">Where everything went</h2>
<table>
<thead>
<tr>
<th>Here</th>
<th>Items</th>
<th>New home</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>contract.d/formats/common/common.json</code></td>
<td><code>FORMAT_TERM_KINDS</code>, <code>FORMAT_TERM_STATUSES</code> (29 words)</td>
<td>plugin-db, domain <code>format</code>: <code>contract.d/format/format.json</code>, names and words unchanged</td>
</tr>
<tr>
<td><code>contract.d/formats/lv2/lv2.json</code></td>
<td>the 24 LV2 terms items (452 terms): <code>LV2_ATOM_TERMS</code>, <code>LV2_BUF_SIZE_TERMS</code>, <code>LV2_CORE_TERMS</code>, <code>LV2_DATA_ACCESS_TERMS</code>, <code>LV2_DYNMANIFEST_TERMS</code>, <code>LV2_EVENT_TERMS</code>, <code>LV2_INSTANCE_ACCESS_TERMS</code>, <code>LV2_LOG_TERMS</code>, <code>LV2_MIDI_TERMS</code>, <code>LV2_MORPH_TERMS</code>, <code>LV2_OPTIONS_TERMS</code>, <code>LV2_PARAMETERS_TERMS</code>, <code>LV2_PATCH_TERMS</code>, <code>LV2_PORT_GROUPS_TERMS</code>, <code>LV2_PORT_PROPS_TERMS</code>, <code>LV2_PRESETS_TERMS</code>, <code>LV2_RESIZE_PORT_TERMS</code>, <code>LV2_STATE_TERMS</code>, <code>LV2_TIME_TERMS</code>, <code>LV2_UI_TERMS</code>, <code>LV2_UNITS_TERMS</code>, <code>LV2_URI_MAP_TERMS</code>, <code>LV2_URID_TERMS</code>, <code>LV2_WORKER_TERMS</code></td>
<td>plugin-db, domain <code>lv2</code>: <code>contract.d/lv2/lv2.json</code>, names and terms unchanged (omx-contract's terms kind), beside the F1 mapping of the LV2 units, designations and port properties to the standard words (sorting pass V27a, F1, O1)</td>
</tr>
<tr>
<td><code>contract.d/formats/clap/clap.json</code></td>
<td>the 58 CLAP terms items (297 terms), <code>CLAP_COLOR_TERMS</code> to <code>CLAP_VERSION_TERMS</code></td>
<td>omx-clap-core, domain <code>clap</code>, with the F2 mapping (sorting pass V27b, O2)</td>
</tr>
<tr>
<td><code>include/omxcontract/omx_formats.h</code>, <code>share/omx-formats/omx_formats.py</code>, <code>ts/formats.js</code>, <code>ts/formats.d.ts</code></td>
<td>the renders of the 82 items</td>
<td>none: nothing includes or imports them (a grep over every repository finds no reader); an owner renders its own domain when a reader needs it. Their comparison with omx-contract's renders left with those renders (omx-contract renders no format terms after V27b): <code>make check</code> no longer makes it, and the files stay here unchanged until the archive</td>
</tr>
<tr>
<td><code>test/golden/terms.digest</code></td>
<td>the digest of the 82 classic items</td>
<td>split: plugin-db <code>tests/golden/lv2-terms.digest</code> (the 24 LV2 items, <code>tests/lv2_domain_test.py</code>); the CLAP half with omx-clap-core's domain</td>
</tr>
<tr>
<td><code>tools/check.sh</code>, <code>tools/terms-digest.mjs</code>, <code>Makefile</code></td>
<td>the tree's check and install</td>
<td>each owner's own tests and install of its domains</td>
</tr>
<tr>
<td><code>debian/</code>, <code>packaging/omx-formats.spec</code>, <code>.github/</code>, <code>.githooks/</code></td>
<td>packaging and CI of a package never released</td>
<td>none: no package is built</td>
</tr>
</tbody>
</table>
<p>The prefix change of the open pull request #2 (<code>FORMATS_LV2_*</code>, <code>FORMATS_CLAP_*</code>, <code>FORMATS_COMMON_*</code>) is not needed under
the new homes: the domains <code>lv2</code>, <code>clap</code> and <code>format</code> take the names as they are. Its <code>$schema</code> statement is in
plugin-db's domains.</p>
<h2 id="what-it-was">What it was</h2>
<p>The plugin-format vocabulary of OpenMixer: the identifiers, numbers and terms of the plugin formats OpenMixer hosts
(CLAP, LV2, and any format added later), each mapped under its own name with its status for us. It is one domain
module per format, shared terms in a common module, every module a self-describing OpenAPI-3.1-style document with
its own version, shipped with its catalogs. The loader, the validator and the renderers are
<a href="https://github.com/Open-Mixer/omx-contract">omx-contract</a>'s; this package holds the data only.</p>
<h2 id="layout">Layout</h2>
<pre><code>contract.d/formats/common/    the words every format's terms use: FORMAT_TERM_KINDS and FORMAT_TERM_STATUSES
contract.d/formats/clap/      the CLAP terms
contract.d/formats/lv2/       the LV2 terms
contract.d/formats/&lt;module&gt;/catalogs/&lt;lang&gt;.json   the module's translations
</code></pre>
<p>The modules carry the 82 terms items omx-contract's <code>data/formats/</code> held (297 CLAP terms, 452 LV2 terms), moved
unchanged: <code>test/golden/terms.digest</code> is the digest of the classic items and <code>make check</code> holds the modules to it. No
term has a translation today (no catalog of omx-contract keys a format item), so there is no catalog to move; a module's
translations go in <code>contract.d/formats/&lt;module&gt;/catalogs/&lt;lang&gt;.json</code>, which omx-contract's reader takes with the module
(owner <code>omx-formats</code>).</p>
<p>The renders, committed (until the sorting pass held to omx-contract's renders by <code>make check</code>; that comparison left with omx-contract's format renders): <code>include/omxcontract/omx_formats.h</code> (the C header),
<code>share/omx-formats/omx_formats.py</code> (the Python module) and <code>ts/formats.js</code> with <code>ts/formats.d.ts</code> (the TypeScript
values). They are byte for byte what omx-contract rendered from its own <code>data/formats/</code> before the move.</p>
<p>A new format is a new module; no other module's version or consumers change. A consumer reads the modules it
speaks. Modules refer to each other by <code>$id</code>, never by file path.</p>
<h2 id="status-never-released-folded-and-to-be-archived">Status: never released; folded and to be archived</h2>
<p>There is NO release and NO tag, and none will be cut: the fold above replaces the plan below. The plan, kept as it was
written: a package of omx-formats would ship the same files as
omx-contract's <code>omx-contract-data</code> until omx-contract removes <code>data/formats/</code> (omx-contract#90, after moves 2, 6 and
11 of omx-contract#81), so the first tag, <code>v0.1.0</code>, is cut only with the omx-contract release that removes it
(expected 3.21.0), and the packages floor that release (<code>omx-contract-data &gt;= 3.21.0</code>). No release workflow exists
yet: it is added with that tag (as omx-contract's <code>release.yml</code>, run by a <code>v*</code> tag only; a package is published by a
tag and never by a push or a pull request). The packages: <code>omx-formats</code> (the modules and the Python module) and
<code>omx-formats-devel</code> / <code>libomx-formats-dev</code> (the C header, nothing else).</p>
<h2 id="work-on-it">Work on it</h2>
<p><code>make check</code> parses every module; with <code>OMX_CONTRACT</code> set to the omx-contract command it validates them (the omx-contract of ci.yml's pin) and holds the terms to the classic digest. <code>make install DESTDIR=...</code> installs <code>contract.d/</code>. A
pull request runs the fast checks only; the packages build on <code>workflow_dispatch</code> and on a <code>v*</code> tag.</p>
<p>Licence: GPL-3.0-or-later.</p>
`}],r={repo:e,commit:t,pages:n};export{t as commit,r as default,n as pages,e as repo};