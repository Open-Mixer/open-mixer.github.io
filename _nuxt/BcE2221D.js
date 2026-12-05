var e=`plugin-qualify`,t=`68328dc65cd06517b59476379aa13b7159857c6f`,n=[{slug:``,src:`README.md`,title:`plugin-qualify`,source:`https://github.com/Open-Mixer/plugin-qualify/blob/68328dc65cd06517b59476379aa13b7159857c6f/README.md`,toc:[{id:`install`,title:`Install`},{id:`start`,title:`Start`},{id:`documentation`,title:`Documentation`},{id:`licence`,title:`Licence`}],html:`<h1 id="plugin-qualify">plugin-qualify</h1>
<p>Can this audio plugin be hosted in a real-time audio engine, and at what cost? <code>plugin-qualify</code>
scans an LV2 or CLAP plugin, measures it offline (latency and CPU cost per rate and quantum),
runs it under a real host, and gives one verdict. <code>plugin-qualify-sync</code> keeps a record for every
plugin installed on a machine, rescanning when a plugin directory changes.</p>
<h2 id="install">Install</h2>
<p>Fedora 45 (x86_64):</p>
<pre><code>sudo dnf install https://www.openmixer.org/rpm/openmixer-release.noarch.rpm
sudo dnf install plugin-qualify
</code></pre>
<p>Debian trixie, including Raspberry Pi OS (arm64):</p>
<pre><code>curl -fsSLO https://www.openmixer.org/deb/openmixer-release.deb &amp;&amp; sudo apt install ./openmixer-release.deb
sudo apt update
sudo apt install plugin-qualify
</code></pre>
<p>The npm package (<code>npm install -g @openmixer/plugin-qualify</code>) carries the TypeScript command only;
the native CLAP prober and LV2 measurer come with the RPM or DEB.</p>
<h2 id="start">Start</h2>
<pre><code>plugin-qualify urn:example:my-plugin          # one plugin, by URI
plugin-qualify ./my-plugin.lv2                # every plugin in a bundle
plugin-qualify --all --out ./qualification   # every installed LV2 and CLAP plugin, one record each
plugin-qualify compare --all --out ./compare  # every plugin under omx-clap-host, plugin-hostd, mod-host and jalv
plugin-qualify --help                         # every option and its default
</code></pre>
<p>Exit code: <code>0</code> every plugin qualified, <code>1</code> some did not, <code>2</code> something could not be measured.
<code>man plugin-qualify</code> and <code>man plugin-qualify-sync</code> describe the commands.</p>
<h2 id="documentation">Documentation</h2>
<p><a href="https://www.openmixer.org/projects/plugin-qualify">https://www.openmixer.org/projects/plugin-qualify</a>, and in this repository the full guide
(<a href="https://github.com/Open-Mixer/plugin-qualify/blob/68328dc65cd06517b59476379aa13b7159857c6f/docs/overview.md">docs/overview.md</a>): the measurement grid, the verdicts and what they mean,
host profiles, the JSON document, qualifying every plugin on a machine and keeping the records.
Building from a checkout: <a href="https://github.com/Open-Mixer/plugin-qualify/blob/68328dc65cd06517b59476379aa13b7159857c6f/BUILDING.md">BUILDING.md</a>.</p>
<h2 id="licence">Licence</h2>
<p>GPL-3.0-or-later. See <a href="https://github.com/Open-Mixer/plugin-qualify/blob/68328dc65cd06517b59476379aa13b7159857c6f/LICENSE">LICENSE</a>.</p>
`}],r={repo:e,commit:t,pages:n};export{t as commit,r as default,n as pages,e as repo};