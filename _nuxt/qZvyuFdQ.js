var e=`omx-contract`,t=`00ca3407951da11317a5bec6b1f110b8f1955a69`,n=[{slug:``,src:`README.md`,title:`omx-contract`,source:`https://github.com/Open-Mixer/omx-contract/blob/00ca3407951da11317a5bec6b1f110b8f1955a69/README.md`,toc:[{id:`install`,title:`Install`},{id:`start`,title:`Start`},{id:`documentation`,title:`Documentation`},{id:`licence`,title:`Licence`}],html:`<h1 id="omx-contract">omx-contract</h1>
<p>The OpenMixer declarations as data: what a value may be (a travel, a default, a kernel constant, a list),
written once as JSON, checked by a JSON Schema and rendered into the languages that read it (a C header,
TypeScript, resolved JSON). The mixer engine, the DSP library and the plugins all take their ranges, defaults and
constants from the same definitions, so a knob means the same thing on the console, in a plugin and in a test.</p>
<h2 id="install">Install</h2>
<p>Fedora 45 (x86_64, aarch64):</p>
<pre><code>sudo dnf install https://www.openmixer.org/rpm/openmixer-release.noarch.rpm
sudo dnf install omx-contract-devel
</code></pre>
<p>Debian trixie (amd64, arm64), also Raspberry Pi OS and Zynthian:</p>
<pre><code>cd /tmp &amp;&amp; curl -fsSLO https://www.openmixer.org/deb/openmixer-release.deb &amp;&amp; sudo apt install ./openmixer-release.deb
sudo apt update &amp;&amp; sudo apt install libomx-contract-dev
</code></pre>
<p>JavaScript and TypeScript: <code>npm install @openmixer/omx-contract</code> (the CLI is <code>omx-contract</code>).</p>
<p>Python: <code>python3-omx-contract</code> (rpm and deb), the package <code>omx_contract</code> with the catalog, scale and CLAP readers.</p>
<h2 id="start">Start</h2>
<pre><code class="language-c">#include &lt;omxcontract/omx_contract_limits.h&gt;
</code></pre>
<pre><code>cc -c app.c $(pkg-config --cflags omx-contract)
omx-contract render --target json --installed     # every declaration in the contract directory
</code></pre>
<pre><code class="language-python">import omx_contract.catalog
import omx_contract.scale

ca = omx_contract.catalog.load_catalog(&quot;plugin-db&quot;, &quot;ca&quot;)   # an owner's installed Catalan catalog
omx_contract.scale.scale_position({&quot;scale&quot;: &quot;log&quot;, &quot;min&quot;: 20, &quot;max&quot;: 20000}, 1000)   # 0.5663
</code></pre>
<h2 id="documentation">Documentation</h2>
<p><a href="https://www.openmixer.org/projects/omx-contract">https://www.openmixer.org/projects/omx-contract</a>, <code>man omx-contract</code>, and in this repository: what the package
holds, pinning a version and where each subject is (<a href="https://github.com/Open-Mixer/omx-contract/blob/00ca3407951da11317a5bec6b1f110b8f1955a69/docs/overview.md">docs/overview.md</a>); building
(<a href="https://github.com/Open-Mixer/omx-contract/blob/00ca3407951da11317a5bec6b1f110b8f1955a69/BUILDING.md">BUILDING.md</a>). The installed C headers are documented for doxygen, every public declaration from the
item that declares it; <code>make doxygen-check</code> holds the undocumented ones to a baseline that only shrinks
(<a href="https://github.com/Open-Mixer/omx-contract/blob/00ca3407951da11317a5bec6b1f110b8f1955a69/docs/render.md">docs/render.md</a> &quot;Documentation&quot;).</p>
<h2 id="licence">Licence</h2>
<p>GPL-3.0-or-later. See <a href="https://github.com/Open-Mixer/omx-contract/blob/00ca3407951da11317a5bec6b1f110b8f1955a69/LICENSE">LICENSE</a>.</p>
`}],r={repo:e,commit:t,pages:n};export{t as commit,r as default,n as pages,e as repo};