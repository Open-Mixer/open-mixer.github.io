var e=`libsurface`,t=`0be1b5e0a0585e403c698730e06f1e0cb5180be8`,n=[{slug:``,src:`README.md`,title:`libsurface`,source:`https://github.com/Open-Mixer/libsurface/blob/0be1b5e0a0585e403c698730e06f1e0cb5180be8/README.md`,toc:[{id:`install`,title:`Install`},{id:`start`,title:`Start`},{id:`documentation`,title:`Documentation`},{id:`licence`,title:`Licence`}],html:`<h1 id="libsurface">libsurface</h1>
<p>The device behaviour of a motorised control surface, written once in C for every surface and every host: the motor-fader policy, touch, the bank window, a shadow of the whole board and its replay, meter steps and LED ring rendering. A Behringer X-Touch, a Digidesign Control|24 and, later, a ProControl run on the same code; a mixer or DAW links it and keeps only its mixing semantics (what a strip shows, names, colours, its verbs).</p>
<p>It speaks no wire, owns no socket, thread or clock, and knows no channel or verb. The core is one library; each device family is an optional module with its own library and package: <code>libsurface-mackie</code> (the X-Touch, over <a href="https://github.com/Open-Mixer/libmackie">libmackie</a>) and <code>libsurface-diginet</code> (the Control|24, over <a href="https://github.com/Open-Mixer/libdiginet">libdiginet</a>), with <code>surface-c24</code>, a tool that drives a desk through the whole stack.</p>
<h2 id="install">Install</h2>
<p>Fedora 44:</p>
<pre><code>sudo dnf install https://www.openmixer.org/rpm/openmixer-release.noarch.rpm
sudo dnf install libsurface-devel libsurface-mackie-devel libsurface-diginet-devel
</code></pre>
<p>Debian bookworm and trixie (also Raspberry Pi OS):</p>
<pre><code>curl -fsSLO https://www.openmixer.org/deb/openmixer-release.deb &amp;&amp; sudo apt install ./openmixer-release.deb
sudo apt install libsurface-dev libsurface-mackie-dev libsurface-diginet-dev
</code></pre>
<p>Install only the modules for the surfaces you drive.</p>
<h2 id="start">Start</h2>
<pre><code class="language-c">#include &lt;surface/surface.h&gt;

struct surface *s;
surface_create(&amp;s, &amp;config);                    /* the backend ops, the event callback, the geometry */
surface_fader_served(s, target, 0.75, now_us);  /* the host's value -&gt; the motor, by the policy */
surface_tick(s, surface_deadline(s, now_us));   /* the timers, on the caller's clock */
</code></pre>
<pre><code>cc app.c $(pkg-config --cflags --libs libsurface-mackie)
</code></pre>
<p><code>surface-c24</code> drives the first Control|24 that announces (<code>man surface-c24</code>).</p>
<h2 id="documentation">Documentation</h2>
<p><a href="https://www.openmixer.org/projects/libsurface">https://www.openmixer.org/projects/libsurface</a>, and in this repository: the modules and their packages, what the behaviour layer does, the Mackie and DigiNet modules and the API (<a href="https://github.com/Open-Mixer/libsurface/blob/0be1b5e0a0585e403c698730e06f1e0cb5180be8/docs/overview.md">docs/overview.md</a>); building and testing (<a href="/projects/libsurface/building">BUILDING.md</a>).</p>
<h2 id="licence">Licence</h2>
<p>GPL-3.0-or-later. See <a href="https://github.com/Open-Mixer/libsurface/blob/0be1b5e0a0585e403c698730e06f1e0cb5180be8/LICENSE">LICENSE</a>.</p>
`},{slug:`building`,src:`BUILDING.md`,title:`Building libsurface`,source:`https://github.com/Open-Mixer/libsurface/blob/0be1b5e0a0585e403c698730e06f1e0cb5180be8/BUILDING.md`,toc:[{id:`tests`,title:`Tests`},{id:`the-diginet-module`,title:`The DigiNet module`},{id:`the-mackie-module`,title:`The Mackie module`}],html:`<h1 id="building-libsurface">Building libsurface</h1>
<p>A hand-kept Makefile, no build system to configure. You need a C11 compiler and <code>make</code>.
Nothing else: no library outside libc and libm.</p>
<pre><code>make                          # libsurface.a
make test                     # the unit suite, the same command CI runs
make shared                   # libsurface.so, as the packages build it
make install PREFIX=/usr/local [DESTDIR=...]
make clean
</code></pre>
<p>The code is plain C11 built with <code>-Wall -Wextra -Werror</code>, so a warning is a build failure.
<code>CC</code> and <code>CFLAGS</code> can be overridden on the command line; the warning flags are kept even then.</p>
<p><code>make install</code> copies the header to <code>$(PREFIX)/include/surface/</code>, the archive to
<code>$(PREFIX)/lib</code> (<code>LIBDIR=</code> to change it) and a pkg-config file, so a consumer builds with:</p>
<pre><code>cc app.c $(pkg-config --cflags --libs libsurface)
</code></pre>
<p>(<code>--static</code> adds libm for a link against the archive.)</p>
<h2 id="tests">Tests</h2>
<p>Every test runs through <code>tests/run-test.sh</code>, which gives it a timeout: a hang is a failure,
never a stalled build. A test that exits 77 proved this machine cannot host it and is reported
as SKIP, never as a pass.</p>
<p>The suites need no device. <code>tests/harness.h</code> is a fake backend that records every write, a
fake host that answers the surface's moves the way a console does (echoing at once, lagging,
or refusing), and a virtual clock that runs the surface's timers in order:</p>
<ul>
<li><code>test_motor</code>: the motor policy, case by case as the X-Touch driver's suite proved it;</li>
<li><code>test_audit</code>: the motor-law audit of 2026-09-25 and the fast-throw round trip;</li>
<li><code>test_bank</code>: the bank window;</li>
<li><code>test_meter</code>: meter ballistics, ring rendering, and the step law against
<code>tests/golden/meter-steps.txt</code>, vectors generated once from the TypeScript law and fixed;</li>
<li><code>test_c24</code>: the Control|24's rules: release debounce, set-point echo, the replay on every
session.</li>
</ul>
<p>The script checks: <code>constants-check.sh</code> (each timing constant declared once, in the header),
<code>conformance-packaging.sh</code> (the version and soname agree in every packaging copy),
<code>test_install.sh</code> (a consumer builds against an installed tree through pkg-config alone),
and <code>test_workflows.sh</code> (the workflows parse).</p>
<p>What the repository publishes is checked by Open-Mixer/.github's shared checks, which CI runs
through its <code>public-sources-check</code> workflow: a pull request's commit messages carry no
attribution line, and no tracked file points into a private repository. <code>make public-sources</code>
runs the second from a checkout of Open-Mixer/.github (<code>OPENMIXER_DOTGITHUB</code>, else
<code>~/.cache/omx/openmixer-dotgithub</code>, the cache clone). The commit-msg hook in <code>.githooks/</code> runs the first; enable it once
per clone with <code>git config core.hooksPath .githooks</code>.</p>
<h2 id="the-diginet-module">The DigiNet module</h2>
<p><code>libsurface-diginet</code> and <code>tools/surface-c24</code> need libdiginet with the desk mux
(<code>diginet/transport/diginet_mux.h</code>, libdiginet 0.1.10 and later). <code>DIGINET</code> says what to do:</p>
<pre><code>make                                   # DIGINET=auto: the module when libdiginet is found, else a SKIP line
make DIGINET=yes                       # the module, or a failed build (the packages)
make DIGINET=no                        # the core alone
make DIGINET_SRC=../libdiginet         # libdiginet from a built source tree instead of pkg-config
make DIGINET_SRC=../libdiginet test    # + the module's tests
</code></pre>
<p>A source tree is linked from its archives, into the shared library too: that is for working on
the two together, never for a package. <code>make shared</code> adds <code>libsurface-diginet.so</code> (its own soname,
<code>SURFACE_DIGINET_ABI</code>) and <code>surface-c24</code> linked to it; <code>make install</code> adds the header,
<code>libsurface-diginet.pc</code> and the tool.</p>
<p><code>surface-c24</code>'s default helper is <code>DIGINET_SRC</code>'s <code>tools/diginet-packet-helper</code>, else
<code>diginet-packet-helper</code> in PATH (<code>SURFACE_C24_HELPER=</code> builds it to look in PATH always, as the
packages do; <code>--helper PATH</code> overrides either at run time). The helper needs
<code>setcap cap_net_raw+ep</code> (libdiginet's <code>docs/diginet-packet-helper.1</code>).</p>
<p>The module's tests, in <code>tests/diginet/</code>, run after the core's:</p>
<ul>
<li><code>test_diginet</code>: the module against libdiginet's desk emulator, in process, on a virtual clock:
the board replayed on every ONLINE; each report of a touched cap echoed as its set-point, and
once more at the release with no snap; a host move on an untouched cap and never on a touched
one; the inputs; a deaf desk and a foreign session as warnings; the repaint after a desk
restart and at the first announce after a host restart; a desk that goes and comes back;</li>
<li><code>test_c24_tool</code>: <code>surface-c24</code> itself, unprivileged, its socket from <code>diginet-packet-helper</code>,
against the emulator on a veth pair in a user and network namespace of the test's own. SKIP
with no helper or no such namespace, which is every container job; CI's <code>DigiNet module on the runner</code> job has both, and a skip there fails it;</li>
<li><code>test_install.sh</code>: the module installed, a consumer built through pkg-config alone;</li>
<li>the tests run on libdiginet's desk emulator and child harness, <code>libdiginet-emu</code> (libdiginet
0.1.8 and later install them as test support), from <code>DIGINET_SRC</code> or through pkg-config; without
<code>diginet/testsupport/emu_child.h</code> they fail;</li>
<li><code>no-emu-copy.sh --self-test</code> (in every <code>make test</code>): no C file of this tree defines the emulator
again, and in a scratch copy of the tree (with and without git metadata) a planted copy of
<code>desk_emu.h</code> must turn the check red and its removal green.</li>
</ul>
<h2 id="the-mackie-module">The Mackie module</h2>
<p><code>libsurface-mackie</code> is built when libmackie is found: through pkg-config, or from a built tree with
<code>MACKIE_SRC=../libmackie</code>. <code>MACKIE=auto</code> (the default) builds it when found, <code>MACKIE=yes</code> stops the
build when not, <code>MACKIE=no</code> never builds it. <code>make test</code> runs <code>tests/mackie/test_mackie</code> when it is
built, and says SKIP when it is not.</p>
`}],r={repo:e,commit:t,pages:n};export{t as commit,r as default,n as pages,e as repo};