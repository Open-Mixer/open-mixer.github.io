var e={slug:`ph-the-plugin-hostd-engine-on-zynthian`,order:50,title:`"PH: plugin-hostd as a Zynthian engine, for users and admins"`,summary:`PH is an optional Zynthian engine that runs LV2 and CLAP plugins in worker processes of one plugin-hostd daemon, keeps a crash inside one worker, can run a whole chain in one worker and builds its menus from what was measured on the device. This note is the chapter's map; each part has its page in the Zynthian fork.`,measured:`Raspberry Pi 5 (4 GB) with Zynthian and an Mbox 2, 29 November 2026; plugin-hostd 0.22.4, omx-clap-host 0.36.0, omx-plugins 0.22.5, mod-host 0.10.6, jalv 1.6.9.`,topic:`zynthian`,superseded:``,toc:[{id:`what-ph-is`,title:`What PH is`},{id:`using-it`,title:`Using it`},{id:`the-guitar-rack-measured`,title:`The guitar rack, measured`},{id:`where-it-stands`,title:`Where it stands`}],html:`<h2 id="what-ph-is">What PH is</h2>
<p>Zynthian runs LV2 effects with jalv, one process per plugin, or with MOD-UI's mod-host, every plugin in one process.
PH is a third way: one plugin-hostd daemon, speaking mod-host's protocol, runs plugins in workers. A worker is one
process and one JACK client; it runs one plugin, a whole serial run of a chain, or several plugins pooled. A worker that
crashes is restarted with its plugins' values while the rest plays on. LV2 and CLAP plugins share chains. jalv stays
Zynthian's default; PH is one setting, <code>ZYNTHIAN_PLUGIN_ENGINE=plugin-hostd</code>
(<a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/what-is-ph.md">what PH is</a>, <a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/install.md">install</a>).</p>
<h2 id="using-it">Using it</h2>
<ul>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/first-rack.md">A first rack</a>: add a PH plugin, play, save.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/guitar-rack.md">The guitar rack, step by step</a>: gate, amp, cabinet, EQ, delay and reverb as one rack.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/workers-and-pools.md">Workers and pools</a>: where each plugin runs, and why (processor options, Grouping).</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/choosing-plugins.md">Choosing plugins</a>: suitable, isolated, unsuitable; the stars and the gears in the menus.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/presets-and-snapshots.md">Presets and snapshots</a>: Factory and User banks, Compare A to D, converting old snapshots.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/panels.md">Panels on the touch screen</a>: curves, meters, bar groups, touch, the spectrum, the looks.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/latency.md">Latency and the warm-up</a>, <a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/troubleshooting.md">troubleshooting and crash recovery</a>, <a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/faq.md">FAQ</a>.</li>
</ul>
<h2 id="the-guitar-rack-measured">The guitar rack, measured</h2>
<p>Seven LV2 guitar plugins with every stomp on, on a Raspberry Pi 5, JACK on an Mbox 2 at 48000 Hz and 128 frames, three
repeats:</p>
<table>
<thead>
<tr>
<th>Host</th>
<th>DSP load %</th>
<th>xruns</th>
<th>processes</th>
<th>memory (PSS) MB</th>
</tr>
</thead>
<tbody>
<tr>
<td>PH, the chain in one worker</td>
<td>11.38</td>
<td>0</td>
<td>2</td>
<td>45.7</td>
</tr>
<tr>
<td>PH, pooled</td>
<td>12.86</td>
<td>0</td>
<td>2</td>
<td>46.0</td>
</tr>
<tr>
<td>PH, a worker per plugin</td>
<td>13.49</td>
<td>0</td>
<td>8</td>
<td>118.7</td>
</tr>
<tr>
<td>mod-host</td>
<td>12.51</td>
<td>0</td>
<td>1</td>
<td>63.2</td>
</tr>
<tr>
<td>jalv</td>
<td>13.08</td>
<td>6</td>
<td>7</td>
<td>193.5</td>
</tr>
</tbody>
</table>
<p>The method and the earlier runs: <a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/benchmarks.md">benchmarks</a> and the note
<a href="/technical-notes/plugin-hostd-on-a-raspberry-pi-5">plugin-hostd on a Raspberry Pi 5</a>.</p>
<h2 id="where-it-stands">Where it stands</h2>
<p>The engine and its screens are prepared for Zynthian as a series of pull requests, all opt-in. Curves for omx-plugins
0.22.5 wait for the next omx-clap and plugin-qualify releases; until then a curve frame is empty. The meter law comes
from omx-dsp's meter view library, <code>libomxdsp-view0</code>.</p>
`},t={slug:`ph-the-plugin-hostd-engine-on-zynthian`,order:50,title:`"PH: plugin-hostd com a motor de Zynthian, per a usuaris i administradors"`,summary:`PH és un motor opcional de Zynthian que executa connectors LV2 i CLAP en processos treballadors d'un sol dimoni plugin-hostd, manté una fallada dins d'un sol treballador, pot executar una cadena sencera en un sol treballador i construeix els menús a partir del que s'ha mesurat a l'aparell. Aquesta nota és el mapa del capítol; cada part té la seva pàgina a la bifurcació de Zynthian.`,measured:`Raspberry Pi 5 (4 GB) amb Zynthian i una Mbox 2, 29 de novembre del 2026; plugin-hostd 0.22.4, omx-clap-host 0.36.0, omx-plugins 0.22.5, mod-host 0.10.6, jalv 1.6.9.`,topic:`zynthian`,superseded:``,toc:[{id:`que-es-ph`,title:`Què és PH`},{id:`com-es-fa-servir`,title:`Com es fa servir`},{id:`el-rack-de-guitarra-mesurat`,title:`El rack de guitarra, mesurat`},{id:`on-es`,title:`On és`}],html:`<h2 id="que-es-ph">Què és PH</h2>
<p>Zynthian executa els efectes LV2 amb jalv (un procés per connector) o amb el mod-host de MOD-UI, tots els connectors
en un sol procés. PH és una tercera via: un sol dimoni plugin-hostd, que parla el protocol de mod-host, executa els
connectors en treballadors. Un treballador és un procés i un client de JACK; executa un connector, un tram sencer en
sèrie d'una cadena o diversos connectors agrupats. Quan un treballador falla, es torna a engegar amb els valors dels
seus connectors mentre la resta continua sonant. Els connectors LV2 i CLAP comparteixen cadenes. jalv continua sent el
motor per defecte de Zynthian; PH és un sol paràmetre, <code>ZYNTHIAN_PLUGIN_ENGINE=plugin-hostd</code>
(<a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/what-is-ph.md">què és PH</a>, <a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/install.md">instal·lació</a>).</p>
<h2 id="com-es-fa-servir">Com es fa servir</h2>
<ul>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/first-rack.md">Un primer rack</a>: afegir un connector de PH, tocar, desar.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/guitar-rack.md">El rack de guitarra, pas a pas</a>: gate, amplificador, caixa, EQ, retard i reverberació en un sol rack.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/workers-and-pools.md">Treballadors i agrupacions</a>: on s'executa cada connector i per què (opcions del processador, Grouping).</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/choosing-plugins.md">Triar connectors</a>: adequat, aïllat, inadequat; les estrelles i els engranatges dels menús.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/presets-and-snapshots.md">Preajustos i instantànies</a>: bancs Factory i User, Compare de la A a la D, convertir instantànies antigues.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/panels.md">Panells a la pantalla tàctil</a>: corbes, mesuradors, grups de barres, tacte, l'espectre, els aspectes.</li>
<li><a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/latency.md">Latència i escalfament</a>, <a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/troubleshooting.md">resolució de problemes i recuperació de fallades</a>, <a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/faq.md">preguntes freqüents</a>.</li>
</ul>
<h2 id="el-rack-de-guitarra-mesurat">El rack de guitarra, mesurat</h2>
<p>Set connectors LV2 de guitarra amb tots els pedals activats, en una Raspberry Pi 5, JACK en una Mbox 2 a 48000 Hz i 128
mostres, tres repeticions:</p>
<table>
<thead>
<tr>
<th>Amfitrió</th>
<th>Càrrega DSP %</th>
<th>xruns</th>
<th>processos</th>
<th>memòria (PSS) MB</th>
</tr>
</thead>
<tbody>
<tr>
<td>PH, la cadena en un sol treballador</td>
<td>11,38</td>
<td>0</td>
<td>2</td>
<td>45,7</td>
</tr>
<tr>
<td>PH, agrupat</td>
<td>12,86</td>
<td>0</td>
<td>2</td>
<td>46,0</td>
</tr>
<tr>
<td>PH, un treballador per connector</td>
<td>13,49</td>
<td>0</td>
<td>8</td>
<td>118,7</td>
</tr>
<tr>
<td>mod-host</td>
<td>12,51</td>
<td>0</td>
<td>1</td>
<td>63,2</td>
</tr>
<tr>
<td>jalv</td>
<td>13,08</td>
<td>6</td>
<td>7</td>
<td>193,5</td>
</tr>
</tbody>
</table>
<p>El mètode i les execucions anteriors: <a href="https://github.com/Open-Mixer/zynthian-ui/blob/openmixer/docs/ph/benchmarks.md">mesures</a> i la nota
<a href="/technical-notes/plugin-hostd-on-a-raspberry-pi-5">plugin-hostd en una Raspberry Pi 5</a>.</p>
<h2 id="on-es">On és</h2>
<p>El motor i les seves pantalles estan preparats per a Zynthian com una sèrie de peticions d'incorporació, totes
opcionals. Les corbes per a omx-plugins 0.22.5 esperen les properes versions d'omx-clap i plugin-qualify; fins
aleshores el marc d'una corba surt buit. La llei dels mesuradors ve de la biblioteca de vista de mesuradors d'omx-dsp,
<code>libomxdsp-view0</code>.</p>
`},n={en:e,ca:t};export{t as ca,n as default,e as en};