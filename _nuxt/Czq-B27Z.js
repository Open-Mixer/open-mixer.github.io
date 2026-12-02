var e=`omx-plugins`,t=`ed4d40624f3eef7df3d58be68c104029832e0e2c`,n=[{slug:``,src:`README.md`,title:`omx-plugins`,source:`https://github.com/Open-Mixer/omx-plugins/blob/ed4d40624f3eef7df3d58be68c104029832e0e2c/README.md`,toc:[{id:`install`,title:`Install`},{id:`start`,title:`Start`},{id:`documentation`,title:`Documentation`},{id:`licence`,title:`Licence`}],html:`<h1 id="omx-plugins">omx-plugins</h1>
<p>The effects of the OpenMixer console, as plugins you can load
in any host: <strong>CLAP</strong> for Bitwig, REAPER, Carla, openmixer and every other CLAP host, and <strong>LV2</strong> for
Ardour, Carla, MOD and Zynthian (a host generates the MOD GUI from the plugin's description; none is shipped).</p>
<p>The DSP inside each one is the console's own (the <a href="https://github.com/Open-Mixer/omx-dsp">omx-dsp</a>
library), so a plugin sounds the same in your DAW as on the desk, sample for sample. Each plugin is
drawn from one declaration: its CLAP parameters, and its LV2 ports cannot disagree.</p>
<h2 id="install">Install</h2>
<p>On <strong>Fedora</strong>, from the OpenMixer package channel:</p>
<pre><code class="language-sh">sudo dnf install https://www.openmixer.org/rpm/openmixer-release.noarch.rpm
sudo dnf install omx-plugins
</code></pre>
<p>On <strong>Debian</strong> trixie (arm64), <strong>Raspberry Pi OS</strong> and <strong>Zynthian</strong>:</p>
<pre><code class="language-sh">cd /tmp &amp;&amp; curl -fsSLO https://www.openmixer.org/deb/openmixer-release.deb &amp;&amp; sudo apt install ./openmixer-release.deb
sudo apt update &amp;&amp; sudo apt install omx-plugins
</code></pre>
<p><code>omx-plugins</code> installs both formats; <code>omx-plugins-clap</code> or <code>omx-plugins-lv2</code> takes only one.</p>
<h2 id="start">Start</h2>
<p>Rescan plugins in your host and look for the <strong>omx</strong> plugins under openmixer. They land where hosts
look without configuration: <code>/usr/lib/clap</code>, and <code>/usr/lib64/lv2</code> on Fedora or <code>/usr/lib/lv2</code> on Debian.</p>
<h2 id="documentation">Documentation</h2>
<p><a href="https://www.openmixer.org/projects/omx-plugins">https://www.openmixer.org/projects/omx-plugins</a>, and the full documentation at
<a href="https://www.openmixer.org/docs/plugins">https://www.openmixer.org/docs/plugins</a>. In this repository: every plugin and its controls, the
factory presets, the packages and the static library (<a href="https://github.com/Open-Mixer/omx-plugins/blob/ed4d40624f3eef7df3d58be68c104029832e0e2c/docs/catalogue.md">docs/catalogue.md</a>); a
page of parameters per plugin (<a href="https://github.com/Open-Mixer/omx-plugins/blob/ed4d40624f3eef7df3d58be68c104029832e0e2c/docs/plugins/README.md">docs/plugins/README.md</a>); omx-strip's MOD GUI and its
grouped controls, in pictures (<a href="https://github.com/Open-Mixer/omx-plugins/blob/ed4d40624f3eef7df3d58be68c104029832e0e2c/docs/omx-strip-modgui.md">docs/omx-strip-modgui.md</a>); building from
source (<a href="https://github.com/Open-Mixer/omx-plugins/blob/ed4d40624f3eef7df3d58be68c104029832e0e2c/BUILDING.md">BUILDING.md</a>).</p>
<h2 id="licence">Licence</h2>
<p>GPL-3.0-or-later. See <a href="https://github.com/Open-Mixer/omx-plugins/blob/ed4d40624f3eef7df3d58be68c104029832e0e2c/LICENSE">LICENSE</a>.</p>
`}],r={repo:e,commit:t,pages:n};export{t as commit,r as default,n as pages,e as repo};