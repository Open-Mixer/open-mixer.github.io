var e=`libmackie`,t=`967230d4ae267b6aa9fa707a582a6b635724a16f`,n=[{slug:``,src:`README.md`,title:`libmackie`,source:`https://github.com/Open-Mixer/libmackie/blob/967230d4ae267b6aa9fa707a582a6b635724a16f/README.md`,toc:[{id:`install`,title:`Install`},{id:`start`,title:`Start`},{id:`documentation`,title:`Documentation`},{id:`licence`,title:`Licence`}],html:`<h1 id="libmackie">libmackie</h1>
<p>A C library for the Mackie Control (MCU) protocol that motorised MIDI control surfaces such as
the Behringer X-Touch speak: encoders and decoders for motor faders, buttons and their lamps,
V-Pots and their LED rings, the jog wheel, meters, scribble strips and their backlights, the
seven-segment displays and the host-connection handshake.</p>
<p>It is a codec and nothing else. Every function is pure, over caller memory: no MIDI port, no
clock, no thread, no allocation. The host already owns a MIDI transport (ALSA sequencer, raw
MIDI, a DAW's own) and carries the bytes; libmackie says what they are. Which note, CC or
pitch-bend channel each control sits on comes from the host's own surface profile, as a
<code>struct mackie_map</code>.</p>
<h2 id="install">Install</h2>
<p>Fedora 44:</p>
<pre><code>sudo dnf install https://www.openmixer.org/rpm/openmixer-release.noarch.rpm
sudo dnf install libmackie-devel
</code></pre>
<p>Debian bookworm and trixie (also Raspberry Pi OS):</p>
<pre><code>curl -fsSLO https://www.openmixer.org/deb/openmixer-release.deb &amp;&amp; sudo apt install ./openmixer-release.deb
sudo apt install libmackie-dev
</code></pre>
<h2 id="start">Start</h2>
<pre><code class="language-c">#include &lt;mackie/mackie.h&gt;
</code></pre>
<pre><code>cc app.c $(pkg-config --cflags --libs libmackie)
</code></pre>
<h2 id="documentation">Documentation</h2>
<p><a href="https://www.openmixer.org/projects/libmackie">https://www.openmixer.org/projects/libmackie</a>, and in this repository: where the library sits,
the control map and how the codec is held to its TypeScript original
(<a href="https://github.com/Open-Mixer/libmackie/blob/967230d4ae267b6aa9fa707a582a6b635724a16f/docs/overview.md">docs/overview.md</a>); building and testing (<a href="/projects/libmackie/building">BUILDING.md</a>).</p>
<h2 id="licence">Licence</h2>
<p>GPL-3.0-or-later. See <a href="https://github.com/Open-Mixer/libmackie/blob/967230d4ae267b6aa9fa707a582a6b635724a16f/LICENSE">LICENSE</a>.</p>
`},{slug:`building`,src:`BUILDING.md`,title:`Building libmackie`,source:`https://github.com/Open-Mixer/libmackie/blob/967230d4ae267b6aa9fa707a582a6b635724a16f/BUILDING.md`,toc:[{id:`tests`,title:`Tests`},{id:`fuzzing`,title:`Fuzzing`},{id:`the-golden-bytes`,title:`The golden bytes`}],html:`<h1 id="building-libmackie">Building libmackie</h1>
<p>A hand-kept Makefile, no build system to configure. You need a C11 compiler and <code>make</code>.
Nothing else: no library outside libc, not even libm.</p>
<pre><code>make                          # libmackie.a
make shared                   # libmackie.so.&lt;version&gt;, with its soname links
make test                     # the unit suite, the same command CI runs
make install PREFIX=/usr/local [DESTDIR=...]
make clean
</code></pre>
<p>The code is plain C11 built with <code>-Wall -Wextra -Werror</code>, so a warning is a build failure.
<code>CC</code> and <code>CFLAGS</code> can be overridden on the command line; the warning flags are kept even then.</p>
<p><code>make install</code> copies the headers to <code>$(PREFIX)/include/mackie/</code>, the archive to
<code>$(PREFIX)/lib</code> (<code>LIBDIR=</code> to change it) and a pkg-config file, so a consumer builds with:</p>
<pre><code>cc app.c $(pkg-config --cflags --libs libmackie)
</code></pre>
<h2 id="tests">Tests</h2>
<p>Every test runs through <code>tests/run-test.sh</code>, which gives it a timeout: a hang is a failure,
never a stalled build. A test that exits 77 proved this machine cannot host it and is reported
as SKIP, never as a pass.</p>
<ul>
<li><code>test_mcu</code> is the TypeScript MCU suite ported case for case: faders, buttons, V-Pots,
meters, scribble strips, the handshake ground truth and the scribble backlights, with the
refusals a C API adds.</li>
<li><code>test_golden</code> holds every encoder and decoder to <code>tests/golden/mcu_golden.h</code>, the bytes the
TypeScript encoders sent and what the TypeScript decoders read for the same inputs, and
checks that what the encoders send decodes back to what they were given.</li>
<li><code>test_install.sh</code> installs into a scratch root and builds a consumer through pkg-config;
<code>conformance-packaging.sh</code> holds the version and soname copies to one another;
<code>test_workflows.sh</code> parses the CI workflows.</li>
</ul>
<p>The checks on what this repository publishes, commit messages and private references, are
Open-Mixer/.github's, and CI runs them through its <code>public-sources-check</code> workflow; no copy is
kept here. <code>make public-sources</code> runs the private-refs check from a checkout of Open-Mixer/.github
(<code>OPENMIXER_DOTGITHUB</code>, else <code>../freemixer-dotgithub</code>). The commit-msg hook in <code>.githooks</code> is the
shared stub; enable it once per clone with <code>git config core.hooksPath .githooks</code>.</p>
<h2 id="fuzzing">Fuzzing</h2>
<p><code>fuzz/README.md</code> describes the libFuzzer harnesses (clang, <code>make fuzz</code>, <code>make fuzz-run</code>) and the
checks that hold them to their properties (<code>make fuzz-records</code>, <code>fuzz-sabotage</code>, <code>fuzz-coverage</code>).
None of them is part of <code>make test</code>; <code>.github/workflows/fuzz.yml</code> runs them.</p>
<h2 id="the-golden-bytes">The golden bytes</h2>
<p><code>tests/golden/mcu_golden.h</code> is generated, and committed. To compare against a TypeScript MCU
module (compiled to <code>mcu.js</code>, with its dependencies resolvable from where it sits):</p>
<pre><code>node tools/gen-goldens.mjs path/to/mcu.js &gt; tests/golden/mcu_golden.h
git diff tests/golden/mcu_golden.h
</code></pre>
<p>A difference in the header is a change of wire bytes on one side or the other. The generator
draws its sampled inputs from a fixed seed, so the same module writes the same file.</p>
`}],r={repo:e,commit:t,pages:n};export{t as commit,r as default,n as pages,e as repo};