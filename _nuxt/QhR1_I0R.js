import{t as e}from"./DK3Fl9T5.js";import{At as t,F as n,G as r,I as i,M as a,N as o,P as s,Wn as c,_r as l,a as u,o as d}from"./D2Zj6ZUv.js";import{i as f,p}from"./Ca0lLa-4.js";import{x as m}from"#entry";var h=`# Clocking and sample rate

## Rate and clock are two different things

It is worth separating them before anything else, because they are easy to conflate:

- **The sample rate** is a number — 44.1, 48 or 96 kHz. On a Roland desk the operator
  picks it from the REAC menu. It is a *choice*, made once, at the mixer.
- **The clock** is the timing reference everything locks to — who actually generates the
  ticks. That is a *separate* setting, and it does not have to be the mixer.

A rig can take its clock from:

- **the mixer itself** (its internal clock — the common case);
- **a stagebox** on the REAC segment;
- **an external source** — Roland desks have a word-clock connector for exactly this, and
  it is how a REAC rig joins a house clock shared with other digital equipment.

**The one hard rule: exactly one clock master on the network.** Two devices both trying
to be master is the classic cause of clicks, dropouts and links that come and go. If you
change the clock source, change it in one place and confirm everything else is following.

The rate is chosen at the mixer regardless of where the clock comes from — the clock
source supplies the *timing*, not the *number*.

### "REAC master" means: you own the clock pace

These are not two roles that happen to coincide — they are the same statement:

> **Being the REAC master is a way of saying you own the clock pace.**
> Whoever emits the clock *is* the master.

The owner sends the frames; that emission **is** the segment's clock, and everything else
answers on that grid.

**Either end can be the owner.** This is not a property of what a device *is* — a stagebox
can own the pace just as a mixer can. It is a **configuration**, set on each device, and
the job is to make sure the two ends agree:

> **Configure the box and the mixer so that exactly one of them owns the clock.**

Two owners on one segment is the classic fault — clicks, dropouts, links that come and go.
No owner at all is equally broken: nothing emits, nothing locks.

| pace owner | the other end | notes |
| --- | --- | --- |
| the mixer | boxes follow its grid | the ordinary live configuration |
| **a stagebox** | the mixer follows the box's grid | equally valid; the mixer is still the desk, it just does not own the pace |
| a real Roland desk | openmixer follows as a box | what openmixer does in slave role |

Whoever owns the pace still has to get its *rhythm* from somewhere. That is the **clock
reference**, a separate question from ownership:

- its own internal clock — the common case;
- an **external word clock** — Roland desks have the connector, and it is how a REAC rig
  joins a house clock shared with other digital gear.

> **Taking your timing from elsewhere does not change who owns the pace.** A mixer locked
> to house word clock still owns the pace, still grants, still drives the segment. It
> simply derives the rhythm of that pace from another source.

### openmixer needs a real clock before it may own the pace

A Roland desk always has an answer to "where does your rhythm come from" — a crystal on
its own board. openmixer does not. It is software on a general-purpose machine, and its
rhythm has to come from some device on the PipeWire graph. That makes clock reference an
*eligibility* question for us in a way it never is for a hardware desk:

> **openmixer may own the REAC pace only if the graph contains a real hardware clock it
> can follow.** We take the best one available and drive the segment from it.

The reason is that our emission *is* the segment's clock. Every box locks to it. Whatever
jitter is in our reference, we hand to the whole rig with the authority of the master — so
"a clock exists" is not the bar; "a clock worth propagating" is. Not all of them are:

| reference | verdict |
| --- | --- |
| a professional interface with a proper PLL (RME class) | the intended case — this is what the RME is for |
| an ordinary onboard or USB codec | workable, but expect more drift; fine for rehearsal, think twice for a show |
| an **HDMI** sink | unsuitable — its audio timing is a by-product of a display clock |
| \`Dummy-Driver\`, \`Freewheel-Driver\`, any software timer | not a clock at all |

### Why a PLL, and how to see whether you have one

Every digital device keeps time with its own crystal, and no two crystals run at exactly
the same speed. Left alone, a stagebox, an audio interface and the computer's graph each
tick at their own rate and slowly drift apart; the converters between them absorb the drift,
which works, but it is a rig held together by correction rather than by a common clock.

A **phase-locked loop** is the circuit that makes one device follow another's timing: it
compares its own ticks with the reference, steers its oscillator until they line up, and
keeps them lined up while filtering the jitter of the reference out of what it passes on.
That is what makes a clock worth propagating. A professional interface such as the RME has
one, so when it drives the graph, every rate on the graph is steady and the REAC pace derived
from it is steady too. A crystal running free has no loop and drifts; a software timer has
no oscillator to steer and jitters with the machine's load.

The REAC clock panel tells you which of these the rig is running on. Each segment shows its
**pace source**, from best to worst:

| pace source | meaning |
| --- | --- |
| \`phc\` | the network card's own hardware clock, or an external reference feeding it |
| \`graph-ref\` | the graph's clock, driven by locked hardware such as the RME |
| \`box-slope\` | the box's own counter, followed as a frequency reference |
| \`foreign-master\` | another desk owns the pace; we follow it |
| \`free-run\` | nothing worth following was found: the pace runs on the machine's timer |

A properly clocked rig shows \`phc\` or \`graph-ref\`. \`free-run\` is a fallback the panel
reports so that it never passes for normal: audio still flows, the converters still cope,
but the rig is drifting rather than locked, and that is the state to leave before a show.

If nothing better than a software timer is on the graph, the honest configuration is to
**let something else own the pace** — a stagebox owns it perfectly well, and following a
real box clock beats leading with an invented one. Free-running as master is an emergency
measure, not a default.

This does not restrict us to the machine's own hardware: a stagebox's recovered clock is a
first-class reference too. What matters is that the rhythm we emit was measured off real
hardware somewhere, not synthesised from a system timer.

#### What software timing can and cannot do

None of this means software clock discipline is weak — it is how we *use* a good reference,
and it is very good at that. Two axes, and they behave differently:

**Frequency accuracy is recovered, not invented.** Counting frames over a window and
dividing by elapsed time recovers the transmitting crystal to **sub-ppm**, because a crystal
is what is being averaged. This is measured, not theoretical: it is how \`reac-repacer\`'s PLL
nulls long-term drift. So a good reference makes us about as accurate as that reference is.
The corollary is the whole point of the rule above — with no crystal in the loop there is
nothing to average, and disciplining to a host timer only makes that timer's drift *smooth*,
never *right*.

**Emission phase is bounded by the scheduler, not by the filter.** Getting the frame onto
the wire at the intended instant is a different problem, and no amount of loop tuning
improves it. Commodity hardware is fine on the *follower* side — a received frame is a tick,
so the cadence comes in for free — but the *owner* side has to place each frame itself.
Closing that gap wants TSN hardware launch time (\`SO_TXTIME\` offload on i226-class NICs);
without it, software timing still carries scheduler wake jitter.

Which is why the follower role is the easy one and owning the pace is the demanding one: as
a follower we inherit both axes from the master. As the owner we must supply both — accuracy
from a real reference, phase from the machine.

### Where this lives in the console: Setup → Clock

The panel's first control is **Master / Follower** — whether openmixer owns the pace. It is
a setting, kept with the session, not something the desk works out from what is plugged in.

- **Master** lists the devices on the graph that could be the reference, says what each one
  is (audio interface / onboard codec / display audio / software driver) and which one
  PipeWire is actually driving from. The desk picks a sane default; **you can designate one
  yourself, and your choice wins** — an interface it does not recognise is still an
  interface. Only the ones that genuinely cannot carry a pace are refused. The sample-rate
  menu then offers what the segment can run: 44.1, 48 or 96 kHz.
- With **nothing on the graph worth propagating**, Master is not offered at all. Free-running
  is available, but only by ticking it explicitly — the panel says what that means.
- **Follower** shows who owns the pace and the rate we are being given, and the rate menu
  goes read-only: that number is not ours to choose. The transport still free-runs on the
  host clock today, so the panel says *free-running* rather than claiming a lock.

Two owners, no owner, and \`Dummy-Driver\` driving the graph all raise a warning in the
header's warnings panel, so they are visible without the Setup page open.

### The 192 kHz limit is physical

REAC runs over **100 Mb Ethernet**, and the downstream broadcast is 1492 B per frame
regardless of how many inputs the box has. That fixes the bandwidth per direction (the
link is full duplex, so downstream and upstream have separate budgets):

| rate | downstream | upstream, 32 ch |
| --- | --- | --- |
| 44.1 kHz | 45.0 Mbps | 36.6 Mbps |
| 48 kHz | 49.0 Mbps | 39.8 Mbps |
| 96 kHz | 97.9 Mbps | 79.6 Mbps |
| 192 kHz | **195.8 Mbps** | 159.2 Mbps |

At 48 kHz the downstream uses about half the link. At 96 kHz it uses nearly all of it —
tight, but workable, because the traffic is isochronous with one talker per direction and
no contention to lose capacity to. **At 192 kHz it would need roughly twice the link, so
it cannot work on 100 Mb hardware.** That is arithmetic, not a limitation of this
software: it would require gigabit stageboxes, which do not exist in this product line.

A practical planning consequence: at 96 kHz the segment has very little spare headroom.
Keep the REAC link on its own dedicated, non-mirrored port (see
[Wiring and NIC](wiring-and-nic.md)) — a mirrored port is already the wrong topology, and
at 96 kHz there is no capacity to absorb anything unexpected.

### 44.1 kHz: supported, but check your plugins

The transport syncs at 44.1 kHz — this has been done on the rig. Whether you *want* to is
a different question, and a third question again is whether your plugins behave there:
some plugins hold a buffer sized for 48 kHz and report a different latency at 44.1 kHz
than their behaviour at every other rate would predict. That is a plugin matter, not a
transport one.

## Setting the graph rate

The rate is a PipeWire property of the whole graph, not an openmixer setting, and it
cannot be changed on a running graph in a way the mixer can force behind your back — the
mixer's clock controls report what the graph is actually doing.

The rig's rate is a console control, not a configuration file: the clock on the Setup page
sets the graph's rate from the rates the hardware declares, and the console keeps it there
across restarts because it is part of the session. A REAC segment keeps its own pace, chosen
in the REAC clock panel, 44.1, 48 or 96 kHz, and the daemon converts between
the two. Editing PipeWire's configuration by hand is not needed and is not how this console
is meant to be run.

Then restart the session's PipeWire and the mixer:

## When there is other hardware on the graph

If the rig also has an audio interface — an RME, a USB card — it is on the same PipeWire
graph, and it must agree. Two rules:

- Set every device to the same rate. A device that disagrees will be resampled.
- An interface that is present but idle can still be elected the graph's driver, which
  is a well-known source of xruns. If you see dropouts on a rig with an unused capture
  device, see [xruns and driver election](../troubleshooting/xrun-driver-election.md).

That interface is also the rig's clock reference when openmixer owns the REAC pace — see
[openmixer needs a real clock before it may own the pace](#openmixer-needs-a-real-clock-before-it-may-own-the-pace).

## Checking

\`\`\`sh
pw-metadata -n settings | grep clock
\`\`\`

The mixer shows the same facts in its **telemetry** panel: the buffer quantum, the
sample rate and a live xrun counter. If the rate there is not 48000 with a stagebox
connected, fix that before chasing anything else.
`,g=`# REAC stageboxes

openmixer can take its inputs straight off a Roland REAC stagebox and send its outputs
back to the box, with no converter box and no audio-over-IP layer in between. The
transport is handled by \`reac-pw\`, a separate daemon the mixer starts and configures for
you.

This section is what an operator needs to cable, configure and trust the link. It does
not describe the protocol internals — you do not need them, and they are not documented
here.

- **[Supported boxes](reac-boxes.md)** — which models work, how many inputs and outputs
  each gives you, and how you tell the mixer which one is on the wire.
- **[Wiring and the network interface](wiring-and-nic.md)** — the single-master rule,
  what to plug where, and the NIC requirements. **Read this before cabling.** The wrong
  interface produces audio that sounds broken in a way that looks like a decoding bug.
- **[Clocking and sample rate](clocking-and-sample-rate.md)** — who is master, what rate
  the box runs at, and why a mismatched graph rate makes a stagebox sound granular.

## How it fits together

\`\`\`
stagebox  ──(REAC, raw Ethernet)──  NIC  ──  reac-pw  ──  PipeWire  ──  openmixer
\`\`\`

- \`reac-pw\` owns the wire. It runs as the systemd user unit \`reac-pw.service\` and
  presents the box to the rest of the system as two ordinary PipeWire nodes:
  \`reac-capture\` (the box's inputs) and \`reac-playback\` (the box's outputs).
- openmixer sees those nodes exactly as it sees a sound card. You patch them to channels
  in the Patchbay like anything else.
- Head-amp control — phantom power, pad, input sensitivity — travels over the same link.
  See [head-amp control](../manual/head-amp.md) in the operator manual.

## Configuring it

Everything is set from the mixer: **Setup → Adapters → REAC**. That writes
\`~/.config/reac-pw/\` and enables and starts the transport unit. There is no
file to hand-edit for normal use, and nothing about your rig is compiled into any
package — the interface names, the box model and the rates are all runtime
configuration.

See [REAC configuration](../admin/reac-configuration.md) in the administrator guide for
what that file contains.
`,_=`# Supported stageboxes

## The models

| Model | Inputs | Outputs | Identifier |
|---|---|---|---|
| Roland **S-0808** | 8 | 8 | \`s0808\` |
| Roland **S-1608** | 16 | 8 | \`s1608\` |
| Roland **S-4000S** | 32 | 8 | \`s4000s\` |

The identifier in the last column is what the transport is told; the mixer sizes its
\`reac-capture\` node to the box's inputs and its \`reac-playback\` node to the box's
outputs, and labels the ports accordingly.

Declaring the model matters. It is what makes channel 9 on the surface correspond to
input 9 on the box, and it is what stops the desk from offering you inputs the box does
not have.

## Choosing the model in the mixer

**Setup → Adapters → REAC** offers the box model along with the network interface and a
label for the box. The label is yours — "Stage left", "Drums" — and it is what the
patchbay shows.

Two honest limitations of the current Setup screen:

- The model list in Setup offers **S-0808** and **S-1608**. An **S-4000S** works — the
  transport recognizes it on the wire with nothing configured (reac-pw) — but
  the Setup menu cannot express it, so an S-4000S rig leaves the model unset and the box
  declares itself. See [REAC configuration](../admin/reac-configuration.md).
- **One box per REAC segment.** The transport tracks a single stagebox: the first box to
  complete its handshake owns the link, and frames from any other box on the same wire
  are ignored. Driving several boxes at once is designed but not built. If you need two
  boxes, they need two separate segments (two NICs, or two VLANs) and two transport
  instances.

## Which desk the mixer impersonates

REAC has no fixed master — any device on the segment can be the master and the rest
slave to it. When openmixer drives a stagebox it acts as the master, presenting itself as
a Roland desk. Which desk it claims to be is configurable (\`M-200\`, \`M-300\` or \`M-5000\`;
the default is **M-200**), and it changes only the identity on the wire: a box locks to
any of the profiles.

You will normally never touch this. It exists because a box may validate what kind of
device is talking to it.

## What you get in the mixer

Once the box has established:

- \`reac-capture\` appears in the **Patchbay** as a source device band with one row per box
  input, numbered \`1 … N\`.
- \`reac-playback\` appears in the output routing row, so a bus or the main mix can be sent
  to a box output.
- Per-input head-amp control — **+48 V phantom**, **pad**, **sensitivity** — is available
  on the source layer. See [head-amp control](../manual/head-amp.md).

If the box never appears, work through
[the box is not establishing](../troubleshooting/box-not-establishing.md).

## Other boxes

Other REAC devices exist and some of them will very likely work — the handshake is not
model-specific — but only the three models above are declared, sized and labelled by the
mixer, and only they have been run on real hardware. Treat anything else as untested.
`,v=`# Wiring and the network interface

REAC is raw Layer-2 Ethernet. There is no IP, no DHCP and no routing: the mixer and the
stagebox talk directly over the wire with a dedicated EtherType. Everything below follows
from that.

## Use a dedicated wired interface

The interface the transport captures on must be:

- **Wired.** Not Wi-Fi, not a USB tether, not a bridge to anything else.
- **Dedicated to REAC.** Nothing else should share the segment. Management traffic,
  file copies and streaming on the same wire will not corrupt audio, but they will
  compete with it for the very steady packet cadence the link depends on.
- **Up, with no IP address.** REAC needs no addressing. Give the interface no IPv4 and
  no IPv6; an address only adds unrelated traffic to a wire that should carry nothing
  else.

A second physical NIC (or a VLAN on a NIC whose other traffic you control) is the normal
arrangement: one interface for management and the network, one for the stagebox.

A Control|24 never shares the REAC interface, not even on a VLAN of it: REAC's discovery
bursts fill the desk's 10 Mb/s link and the desk stops answering. Give it a NIC of its own,
and switch that NIC off in reac-pw.

## Never use a mirrored switch port

This is the failure that is worth its own heading, because the symptom does not point at
the cause.

A **mirrored** (SPAN / monitor) switch port delivers **every frame twice** — once as the
real frame and once as the mirror copy — and it does so in both directions. Feed the
transport from such a port and every block of audio is played twice. What you hear is
**granular, stuttery audio**, on a link where the box establishes normally, phantom power
works, and metering looks right. It sounds like a broken decoder. It is not.

Mirror ports exist for diagnosis. They are for watching a link, never for carrying one.

The transport does now drop byte-identical duplicate frames, and that guard is what makes
such a link sound clean, so you may not notice you are on a mirrored port at all. Do not
rely on it: it is a robustness guard against duplicated delivery, not a supported
topology. On a correctly-cabled interface it does nothing.

If you suspect this, see
[granulated or stuttery box audio](../troubleshooting/granulated-audio.md).

## Cabling

- **Direct cable** from the mixer's REAC NIC to the box is the simplest and the most
  reliable arrangement. Use it unless you have a reason not to.
- **Through a switch** works. Give REAC its own switch, or its own VLAN on a switch you
  control, and make sure that the port the mixer uses is an ordinary access port — not a
  mirror destination, not a port with storm control or IGMP snooping doing anything
  clever to Layer-2 traffic it does not recognise.
- **Cat 5e or better**, standard Ethernet lengths. REAC runs over ordinary Ethernet
  cabling.

## The single-master rule

Exactly one device on a REAC segment may be the master. When openmixer drives a box, the
mixer **is** the master: it owns the clock and drives the handshake.

That means:

- Do not put a Roland desk that is also acting as master on the same segment. Two masters
  on one wire is not a configuration the box can resolve; the visible result is a box that
  never settles, or one that flaps between establishing and dropping.
- Do not run two copies of the transport on the same interface.
- If a real desk must own the segment, the transport can run as a **slave** instead, but
  that is a different rig topology and not what Setup configures for you.

## Interface names

Interface names are configuration, never a compiled-in default. Find yours with:

\`\`\`sh
ip -br link
\`\`\`

Pick the wired interface that goes to the box and enter it in **Setup → Adapters →
REAC**. If the machine has several similar-looking interfaces, unplug the stagebox and
watch which one loses carrier.

Two names are configurable: the capture interface and the transmit interface. They are
normally the same interface and Setup treats them as one; a split is only useful in
diagnostic rigs.

## A checklist before a show

\`\`\`sh
ip -br link                       # the REAC NIC is UP, with no address
systemctl --user status reac-pw
journalctl --user -u reac-pw -n 50
\`\`\`

Then look at the mixer's Patchbay: the box should be there, with the right number of
inputs.
`,y=`# First boot

A fresh install boots a complete, working console with no configuration and no
environment variables. This page describes what you should see and how to confirm it.

## What starts

\`openmixer-server.service\` runs

\`\`\`
/usr/bin/openmixer-server --config /etc/openmixer/config.json
\`\`\`

and the shipped \`/etc/openmixer/config.json\` is empty:

\`\`\`json
{}
\`\`\`

It has nothing to select. There is one boot path — the console — and it is the product:
a sized input/output topology, its own virtual PipeWire nodes, the plugin catalog, the
buses, the native mix engine. The desk you see on first boot is the desk you will use.


The file is marked \`%config(noreplace)\`, so your edits survive a package upgrade.

## Where the surface lives

nginx terminates TLS and HTTP/2 with a certificate the console issues itself, and serves
the surface at:

\`\`\`
https://<host>:8443/
\`\`\`

The server itself listens on **8080** (loopback only) and nginx proxies \`/api/*\` (the
REST entity API and its \`?watch=1\` live streams), \`/manual\`, \`/health\`, \`/telemetry\` and
\`/patchbay/*\` to it. There is no WebSocket — every live value on the surface arrives over
that same HTTPS connection. Port **8880** carries no API: it only redirects to 8443 and
serves the page a browser uses to install the console's certificate before it trusts it,
at \`http://<host>:8880/trust/\`.

The console's own browser needs nothing — installing \`openmixer-web-ui\` puts the
certificate authority into that machine's system trust store. **Every other device needs
one step, once**: see [Trusting the console's certificate](trust-the-console.md).
See [Ports](../admin/ports.md) for the full picture, and
[the web UI cannot reach the server](../troubleshooting/web-ui-cannot-reach-server.md) if
a device will not connect.

## Health checks

\`\`\`sh
systemctl --user status openmixer-server
curl -sk https://127.0.0.1:8443/health
curl -sk https://127.0.0.1:8443/api/net/binding
\`\`\`

\`/api/net/binding\` answers with the network facts the surface uses (host, port, which
layer set them). \`/health\` answers with the server's liveness view.

From another machine, the equivalent through nginx:

\`\`\`sh
curl -sk https://<host>:8443/health
\`\`\`

## What you should see in the browser

The surface draws a header with the openmixer mark, a connection indicator, the theme
and personality pickers and the two panic buttons; a channel view across the upper part
of the screen; and the fader bay below. The connection indicator is the thing to read
first — it says *Connecting*, *Connected*, *Demo (offline)* or *Disconnected*.

**Demo (offline)** means the browser could not reach a server and is drawing a simulated
board. It is a useful way to learn the controls, but nothing you do in it touches audio.
If you see it on a fresh install, go to
[the web UI cannot reach the server](../troubleshooting/web-ui-cannot-reach-server.md).

## Logs

Both units log to the journal:

\`\`\`sh
journalctl --user -u openmixer-server -f
journalctl --user -u reac-pw -f
\`\`\`

## Does the desk work at all?

Five checks, two minutes, before you trust anything else on the console. If any of these
fail, stop here and fix it before going further — everything else assumes they hold.

1. **The board comes up populated.** Open the surface in a fresh, cold browser tab (not a
   reload of one you had open before) — twice. Every time, the full channel board
   appears: no tab that connects but shows no strips.
2. **A reload keeps the desk.** Reload the tab against a running console. Every strip
   reappears, in the same order, with its name, and the faders sit where the mix left
   them.
3. **A restart reconnects on its own.** Restart the server
   (\`systemctl --user restart openmixer-server\`) while the tab is open. The connection
   indicator shows *Disconnected*, the values on screen do not reset, and the surface
   reconnects by itself once the server is back — no reload needed. Move a fader after it
   reconnects and confirm the move lands.
4. **A restart never leaves audio running unmanaged.** With something audibly playing
   into a channel, restart the server. The room goes silent the moment the server stops
   — never a burst of raw, unmixed audio — and stays silent until the console has
   reconnected and taken the graph back over.
5. **Routing and trims survive a restart.** In the patchbay, assign an input to a
   channel and set a trim on an output, then restart the server. Both are still there
   once it reconnects — routing and trims are part of the session, not the running
   process.

## Next

[Your first session](first-session.md) takes you from this state to audible sound.
`,ee=`# Your first session

Goal: from a silent, freshly-installed console to **one source audible in the main mix**,
saved so it comes back tomorrow. Ten minutes, no stagebox required.

If you do have a REAC stagebox, read [the hardware guide](../hardware/index.md) first —
especially [the network interface rules](../hardware/wiring-and-nic.md) — and then follow
the same steps, choosing a stagebox input instead of a local source at step 2.

## 1. Open the surface and check you are live

Open \`http://<host>:8880/\`. The connection indicator in the header must read
**Connected**. If it reads *Demo (offline)*, stop here — nothing you do will make sound —
and see
[the web UI cannot reach the server](../troubleshooting/web-ui-cannot-reach-server.md).

## 2. Give the desk a source

Everything the machine is playing is patchable. The quickest source is any application:
start music in a media player, or audio in a browser tab.

Open the **Patchbay** chip. Its rows are the live sources the server can see and its
columns are your input channels. The player you just started appears as a new row. Tick
the cell where that row crosses **channel 1**.

More than one source may be summed into a channel. A source feeding several channels is
flagged, with a count, so a fan-out is never invisible.

## 3. Send the main mix somewhere you can hear

Below the patchbay grid, the **output routing** row picks the real sink each bus and the
main output feed. Set **Main** to your headphones or monitor interface.

If Main stays silent from here on, the cause is almost always the output route, not the
mixer: see [silent main output](../troubleshooting/silent-main.md).

## 4. Set the gain before the fader

Select channel 1 in the fader bay and open the **Processing** chip. At the top of the
strip is the **head-amp gain** — the input trim, a different control from the fader.

Bring the trim up until the channel meter sits healthily in its working range and never
touches the clip indicator on the loudest part of the material. The strip's state dot
tells you the same story at a glance: grey for silence, green for signal, red for clip.

Gain first, always. The fader is for balance, not for finding signal.

## 5. Bring the fader up

Push channel 1's fader up to around unity. You should hear it. The main meter moves.

Mute and un-mute the channel to confirm you are hearing the path you think you are.

## 6. Shape it, if you want to

The **Processing** chip lays the channel out in signal order — trim, high-pass, gate,
EQ, dynamics, inserts, fader — with a tab for each part.

- **EQ** draws the channel's response as one curve. Drag a band point sideways for
  frequency, up and down for gain, wheel over it for Q. The high-pass and low-pass points
  sit at each end of the same curve.
- **Gate** and **Compressor** have their own tabs with the same live curve treatment.
- **Plugins** adds LV2 inserts from the curated catalog.

None of this is required to finish the exercise.

## 7. Save the session

Press \`Ctrl\`/\`⌘\`+\`S\`, or use **Save session** in the header. Give it a name.

A session is the whole console: every level, mute, solo and send, the buses, the matrix,
DCA and mute-group membership, every plugin chain with its parameters, the routing and
the surface layout. Loading one moves every connected screen at once.

The **Setup** chip's session browser lists, loads and deletes saved sessions.

## What you now have

A channel with signal, gain staged, routed to a main output you can hear, saved. From
here:

- [Operator manual](../manual/index.md) — the whole desk: buses, DCAs, sends,
  cue/solo, feedback suppression, scenes.
- [REAC hardware](../hardware/index.md) — putting a real stagebox in front of it.
`,te=`# Installing from the console image

The image is a full Fedora bootc install: flash it, answer nothing — **it installs onto the first
disk it finds and erases it** — and the console is running when it reboots. This is the recommended path — see [Packages](packages.md) for the alternative
of installing onto a Fedora you already have.

> **Status.** The \`console\` variant boots, answers \`/health\` and \`/api/plugins\`, issues
> and anchors its own certificate, updates and rolls back between two image tags, and converges
> under the Ansible playbook — all measured on a real qcow2/VM built against a LOCAL dnf tree (the
> published repo still answers 404; five real defects were found and fixed along the way).
> **Not yet measured**: the ISO's unattended install completing end to end (it was mid-install when the build host itself
> rebooted), and the \`desk\` variant's kiosk screen (built, not re-verified after the fixes below).
> The ISO built in this run is **2.3 GB**; first-boot timing is not yet measured.

## Two variants

Every release publishes two images from the one build:

| tag | what it runs |
|---|---|
| \`console\` (\`:44\`) | The server alone — a headless box driven from a laptop, today's rig. |
| \`desk\` (\`:44-desk\`) | The server **plus** a kiosk session that opens the console's own web UI, full-screen, on the box's own monitor. |

Both are the same product at the same version; \`desk\` only adds a screen. A surface that should
show a *different* console's desk (not this box's own server) is not part of either variant —
point a browser or a kiosk unit at that console's address instead, and see
[Trusting the console's certificate](trust-the-console.md) first.

## 1. Download the ISO

Each release publishes \`openmixer-console-fc44-<version>-x86_64.iso\` and
\`openmixer-desk-fc44-<version>-x86_64.iso\` as GitHub Release assets. The version in the
filename is the tag — and the tag is one dnf repo snapshot, so \`/health.version\` on a running
console will read that same string back once it is up (see [Upgrading](upgrading.md)).

Every file comes with a \`<name>.sha256\` beside it. A GitHub release asset holds at most 2 GiB and an
ISO is larger, so an ISO (or a qcow2) over 2 000 000 000 bytes is published as **parts**:
\`<name>.iso.part-00\`, \`<name>.iso.part-01\`, and so on, with the one \`<name>.iso.sha256\` of the whole
file. Download every part and the \`.sha256\`, then, in the folder that holds them:

\`\`\`
cat <name>.iso.part-* > <name>.iso
sha256sum -c <name>.iso.sha256
\`\`\`

The first line joins the parts in order (the numbering is why the shell's \`*\` sorts them right). The
second checks the JOINED file against the published hash and must print \`<name>.iso: OK\`. Do it
before flashing: a missing, truncated or mis-ordered part gives a different hash. **Never flash a
part**, and never flash a file whose check did not say \`OK\`. The same applies to a qcow2
(\`<name>.qcow2.part-*\`). A file published whole has no parts, and the same \`sha256sum -c\` applies to it.

## 2. Write it to a USB stick

\`dd\` it, or use Fedora Media Writer / Balena Etcher if you would rather not type a device path by
hand:

\`\`\`
sudo dd if=openmixer-desk-fc44-<version>-x86_64.iso of=/dev/sdX bs=8M status=progress
\`\`\`

**Double-check \`/dev/sdX\`** — \`dd\` overwrites the device you name with no confirmation and no
undo. \`lsblk\` before you type the command, not after.

## 3. Boot it

Boot the stick from your firmware's boot menu (F12, F11 or Esc on most machines). Whether the
stick boots with Secure Boot on has not been verified yet — the ISO built and its unattended GRUB
selection was proven headless in a VM (no Secure Boot in that path), but the disk write itself was
interrupted by a host reboot before an install completed. If the firmware refuses it, turn Secure
Boot off for the install and tell us.

## 4. Nothing to answer

The install is unattended (the \`console.toml\` kickstart, embedded in the ISO). It
answers the three questions Anaconda would otherwise ask:

- **Disk** — the whole first disk, always. There is no disk picker; a box with more than one
  drive should have any drive it does not want wiped disconnected before this step.
- **User** — \`openmixer\`, password \`openmixer\`, in the \`wheel\` group (so \`sudo\` works, and asks
  for that same password). This is a **documented default** and every console flashed from one
  image starts with it: see [§5a](#5a-the-password) for changing it, and for the switch that makes
  the box ask for its own instead.
- **Timezone** — whatever the image itself carries (UTC, Fedora's own default). Nothing in the
  installer sets this; it is a property of the image, not a question asked at install time.

None of the three configures the desk — the web UI, the audio graph and every per-console fact
in §6 below arrive after the box reboots, never through the installer.

## 5. Reboot; what happens without you

On first boot, \`openmixer-firstboot.service\` runs once: it issues this machine's own TLS
certificate authority and leaf (never the same key two consoles would ever share), anchors that
root into the system trust store, enables the HTTPS block, resolves and labels the web port, and
arms the engine's \`--user\` unit under \`loginctl enable-linger\` so it runs with nobody logged in.
Only once that unit has succeeded does \`gdm.service\` start (\`desk\` variant only) — the ordering is
deliberate: a kiosk that opened before the certificate existed would show a certificate warning on
a screen with no keyboard to dismiss it.

- **\`console\`** — the box is now a headless server. Nothing shows on an attached monitor; reach it
  from another machine's browser (see step 7).
- **\`desk\`** — the box logs in as \`openmixer\` and opens \`https://localhost:8443/\` full-screen. That
  is the console's own web UI, not a separate viewer — see the next section.

**Nothing is asked, and nothing waits.** A console is switched on before a show, often with no
keyboard attached: the boot has no question in it, and the mixer is what appears. If the first-boot
unit ever FAILS, the desk does not open — the machine stays on its text console with that unit's
error printed on it, which is the screen you want when something is wrong, rather than a browser
showing a connection error that looks like a network fault.

## 5a. The password

The image ships one, documented, the same on every box flashed from it:

| | |
|---|---|
| user | \`openmixer\` |
| password | \`openmixer\` |
| can \`sudo\` | yes, in the \`wheel\` group, asking for that same password |
| root | **locked** — there is no root login, on the console or over ssh |

**Change it** on any box that is reachable by people who should not have it. From another machine:

\`\`\`
ssh openmixer@<the console's address>        # password: openmixer
passwd                                       # asks for the old one, then the new one twice
\`\`\`

or at the console itself: \`Ctrl+Alt+F3\` for a text login, \`passwd\`, then \`Ctrl+Alt+F1\` back to the
mixer. Nothing on the console reads this password again — it is an ordinary account password, and
the desk keeps running while you change it.

**Or have each box ask for its own, at its first boot.** One switch, \`/etc/openmixer/firstboot.conf\`:

\`\`\`
ask-console-password = yes
\`\`\`

With that set BEFORE a box's first boot, the console stops on a full-screen prompt and asks for a
password for \`openmixer\`, twice, before the mixer opens; an empty answer or two that do not match
are refused and it asks again. It waits as long as it takes — nobody can answer it remotely, so
this is for boxes someone will be standing at the first time they are switched on. It asks once per
first boot: a machine that completes its first boot is never asked again, and one whose first boot
FAILS partway (no network for the certificate step, say) asks again the next time it is switched
on, together with everything else that first boot does.

To turn it on for a box that has already booted, clear the first-boot stamp as well:

\`\`\`
sudo sed -i 's/^ask-console-password.*/ask-console-password = yes/' /etc/openmixer/firstboot.conf
sudo rm /var/lib/openmixer/.firstboot-done
sudo systemctl reboot
\`\`\`

Two things to know before you enable it:

- **Nothing checks how good the password is.** There is no minimum length and no complexity rule —
  whatever is typed is accepted. Twelve characters or a short passphrase is a sensible house rule;
  the console will not enforce one for you.
- **There is no way back in if it is forgotten.** Root is locked and no other account exists, so a
  console whose password nobody remembers is re-flashed from the ISO (which erases the disk; the
  session and takes on it go with it). With the documented default left in place this cannot
  happen, which is part of why it is the default.

## 6. Plug the boxes in

REAC stageboxes and the RME clock master are hardware this image cannot know about at build time
— see [the hardware guide](../hardware/index.md) for cabling, then
[the Ansible section](#7-per-console-facts-ansible) below for how their NIC names and clock role
reach the console.

## 7. Per-console facts: Ansible

The image is identical on every console it is flashed onto. What makes *this* box this room's
desk — its console size, which NICs carry which REAC segment, which device is the clock master, a
private repo mirror if this room has one, and a TLS re-issue after a rename — is carried by
\`ansible/playbooks/configure-console.yml\` against the \`consoles\` inventory group, not baked into
the image. Trusting the console from an operator's laptop is the separate
[trust page](trust-the-console.md) walk, not an Ansible role — pushing a CA onto a fleet of
laptops the console does not own would be a second door onto the same trust store.

## 8. Open the desk

- On a \`desk\` console's own screen: it is already open.
- From anywhere else, on either variant: \`https://<box-address>:8443/\`. Find the box's LAN address
  the way your network already tells you (DHCP lease list or mDNS); the desk does not display it
  yet.
- **Every *other* device visits \`http://<box-address>:8880/trust/\` first** — the certificate this
  machine minted for itself in step 5 is trusted by nothing else yet. See
  [Trusting the console's certificate](trust-the-console.md); it is not optional.

## Until the project opens

The image and the packages live on private registries for now, and pulling them needs a
credential from the project. Those steps are internal and change when the project opens; ask
for them rather than reading them here.

## 9. Updating and going back

\`bootc-fetch-apply-updates.timer\` (enabled in the image, no updater of our own) pulls the tag the
machine was flashed from. It is bootc's own unit and runs \`bootc update --apply\`, which reboots
the machine when a new image was staged — so leave the timer disabled during a show and update
between shows, or run \`bootc update\` by hand and reboot when it suits you. This has not yet been
observed on an installed console. To go back:

\`\`\`
bootc rollback
systemctl reboot
\`\`\`

The previous deployment is still on disk — rollback does not re-download anything. Proven both
directions on a real VM: \`bootc switch\` to a second tag moves \`/health.version\`
forward after a reboot, and \`bootc rollback\` + reboot moves it back, with zero failed units either
time. See [Upgrading](upgrading.md) for what does and does not restart.

## The RPM path still exists

Everything above is one way to get the same bits [Packages](packages.md) installs with \`dnf\` on a
Fedora you already run. One signed repository feeds both; a dnf user and an image user are running
the same openmixer.
`,ne=`# Installing openmixer

openmixer installs from RPM packages with \`dnf\`. Nothing here assumes a development
checkout: the packages carry the engine, the web surface, the systemd units and a
default configuration that boots a working console on first start.

Read these in order the first time. If you would rather flash a disk image than run \`dnf\`
yourself, start with **[the installable console image](image.md)** instead of step 1 — one
signed repository feeds both paths.

1. **[Packages](packages.md)** — what each package contains, the install order of the
   three-repo stack (\`libreac\` → \`reac-pw\` → \`openmixer\`), and the one command that
   installs a mixer without a stagebox.
2. **[Services](services.md)** — the two systemd **user** units, why lingering is
   required, and how to prove they survive a reboot.
3. **[First boot](first-boot.md)** — what a fresh install does when it starts, where to
   point the browser, and the checks that tell you the install is healthy.
4. **[Your first session](first-session.md)** — a walkthrough from silence to one
   channel audible in the main mix.
5. **[Trusting the console's certificate](trust-the-console.md)** — the one step every
   device other than the console itself needs before a browser will open the surface
   without a warning, per platform, including the two that fail silently.
6. **[Upgrading](upgrading.md)** — what \`dnf upgrade\` does and does not restart, and how
   session files survive a version change.
7. **[The bootable image](image.md)** — the \`bootc\` alternative to installing RPMs by
   hand, and how a console pulls it while the image stays private.

## What you need

- A Fedora host (the packages are built and tested against Fedora 45, x86_64) with PipeWire
  running in the operator's user session.
- Node 26 or newer — pulled in as a package dependency, not something you install by
  hand.
- \`nginx\`, pulled in by \`openmixer-web-ui\`.
- For a REAC stagebox: a **dedicated wired network interface**. See
  [the hardware guide](../hardware/index.md) before you cable anything — the NIC choice
  is the single most common cause of bad audio.

## Where to go afterwards

- [Operator manual](../manual/index.md) — running the desk.
- [Administrator guide](../admin/index.md) — ports, configuration files, environment
  variables, state directories, logs, backup.
- [Troubleshooting](../troubleshooting/index.md) — one page per symptom.
`,re="# Packages and install order\n\nopenmixer ships as a small family of RPMs spread over three repositories. Only the\n`openmixer` ones are needed for a mixer that takes audio from the host's own sound\ndevices; the REAC packages are added when the rig drives a Roland stagebox.\n\n## The packages\n\n| Package | Repository | What it installs |\n|---|---|---|\n| `openmixer` | OpenMixer | A meta-package. Installs nothing itself; pulls in the server and the web UI. |\n| `openmixer-server` | OpenMixer | The engine and control plane under `/usr/lib/openmixer/server`, the command-line wrappers `/usr/bin/openmixer-server` and `/usr/bin/openmixer-patchbay`, the default `/etc/openmixer/config.json`, and the two systemd **user** units. |\n| `openmixer-web-ui` | OpenMixer | The static web surface under `/usr/share/openmixer/web-ui` and the nginx drop-in `/etc/nginx/conf.d/openmixer-web-ui.conf`. Its `%post` issues the console's own certificate under `/etc/openmixer/tls` and enables the https origin once the leaf is there. Requires `nginx` and `openssl`. |\n| `openmixer-plugins-*` | OpenMixer | Meta-packages that pull in a curated set of LV2 plugins (`-live`, `-live-extra`, `-studio`, …). |\n| `reac-pw` | `FreeREAC/reac-pw` | `/usr/bin/reac-pw`, the REAC transport daemon. The binary only — the systemd unit that integrates it belongs to `openmixer-server`. |\n| `libreac` | `FreeREAC/libreac` | The shared REAC library `reac-pw` links against. Installed automatically as a dependency. |\n\n`openmixer-server` **recommends** `reac-pw`. A weak dependency is only considered at the\nmoment openmixer is first installed: if you enable the FreeREAC repository *afterwards*,\na later `dnf upgrade` will not pull `reac-pw` in on its own. Install it explicitly in\nthat case.\n\n## Install order\n\nPackage dependencies handle the order for you when you install from a repository:\n\n```sh\nsudo dnf install openmixer          # server + web UI\nsudo dnf install reac-pw            # only if this rig drives a REAC stagebox\n```\n\n`reac-pw` pulls `libreac` in as an ordinary shared-library dependency.\n\nInstalling from local RPM files instead — for example a set you built yourself — the\norder does matter, because `dnf` will not resolve the FreeREAC packages for you:\n\n```sh\nsudo dnf install libreac-*.rpm\nsudo dnf install reac-pw-*.rpm\nsudo dnf install openmixer-*.rpm openmixer-server-*.rpm openmixer-web-ui-*.rpm\n```\n\n## Plugins\n\nThe channel and output insert chains use LV2 plugins. Install one of the curated sets:\n\n```sh\nsudo dnf install openmixer-plugins-live\n```\n\nIf no plugins are installed the desk still runs — faders, EQ, dynamics, buses and\nrouting are all native — but the plugin picker will be empty. See\n[the empty-catalog troubleshooting page](../troubleshooting/plugin-catalog-empty.md).\n\n## What the install does to the host\n\n- **firewalld**: `openmixer-web-ui` opens TCP **8880** permanently. Removed again on a\n  full uninstall, not on an upgrade.\n- **SELinux**: `openmixer-web-ui` labels `/usr/share/openmixer/web-ui` as\n  `httpd_sys_content_t` so nginx may serve it.\n- **Capabilities**: the `reac-pw` package applies `cap_net_raw,cap_sys_nice=ep` to\n  `/usr/bin/reac-pw` in its own scriptlet. openmixer never runs `setcap` on anything.\n  Raw packet capture and real-time scheduling are what those grant; without them the\n  REAC transport cannot see the wire.\n- **Services**: nothing is enabled automatically. See [Services](services.md).\n\n## Verifying the install\n\n```sh\nrpm -q openmixer openmixer-server openmixer-web-ui reac-pw libreac\ngetcap /usr/bin/reac-pw          # expect cap_net_raw,cap_sys_nice=ep\nopenmixer-server --help\n```\n",ie=`# Enabling the services

openmixer runs as **systemd user units**, not system services. The engine is a native
PipeWire client and has to live inside the session that owns the operator's PipeWire
graph; a system unit would land in a different graph and find no audio devices.

Two units ship with \`openmixer-server\`, both installed to \`/usr/lib/systemd/user/\`:

| Unit | What it runs |
|---|---|
| \`openmixer-server.service\` | \`/usr/bin/openmixer-server --config /etc/openmixer/config.json\` — the mixer engine and control plane. |
| \`reac-pw.service\` | \`/usr/bin/reac-pw\`, serving every declared REAC segment. Reads \`~/.config/reac-pw/reac-pw.env\` plus one \`<iface>.env\` per segment. Owned by the reac-pw package, not by openmixer. |

## Enable lingering first

\`\`\`sh
loginctl enable-linger "$(whoami)"
\`\`\`

This is **required**, not optional. systemd stops a user's units when that user's last
session ends. Without lingering the mixer dies when you log out and does not come back
after a headless reboot.

## Enable the engine

\`\`\`sh
systemctl --user enable --now openmixer-server
sudo systemctl reload nginx
\`\`\`

The web surface is then on \`http://<host>:8880/\`.

## Do not enable the REAC unit by hand

\`reac-pw.service\` is registered by the package but deliberately left disabled.
Configure the transport from the mixer itself — **Setup → Adapters → REAC**. That writes
\`~/.config/reac-pw/\` and enables and starts the unit for you.

Enabling it by hand on a host that declares no interface does not crash-loop: the unit's
command line requires \`REAC_LIVE_IFACE\` to be set and fails fast with a
message naming the Setup path. That is the intended behaviour, but you have gained
nothing over letting Setup do it.

The unit also refuses to start if \`/usr/bin/reac-pw\` has lost its file capabilities. It
checks \`getcap\` before exec and fails with an explicit message rather than dying on a
silent \`EPERM\` inside the capture path. If you ever see that, reinstall or repair the
\`reac-pw\` package.

One further detail worth knowing if you edit the unit: \`NoNewPrivileges=\` is deliberately
**not** set on \`reac-pw.service\`. The kernel ignores file capabilities across
\`execve()\` when that flag is on, which would silently strip \`CAP_NET_RAW\`.

## Prove it survives a reboot

Starting once is not the test. Reboot the machine, do not log in, and check from another
session:

\`\`\`sh
machinectl shell <operator>@ /bin/systemctl --user status openmixer-server reac-pw
\`\`\`

Both should be active. If they are not, lingering is the first thing to check.

## Check the units resolve from the packaged path

\`\`\`sh
systemctl --user list-unit-files | grep -E 'openmixer-server|reac-pw'
\`\`\`

Both should come from \`/usr/lib/systemd/user/\`. A leftover file at
\`~/.config/systemd/user/<name>.service\` **shadows** the packaged unit of the same name,
so a package upgrade will appear to have no effect. That is exactly what this check
catches.

## Restarting

\`\`\`sh
systemctl --user restart openmixer-server
systemctl --user restart reac-pw
\`\`\`

Restarting the REAC unit is safe with a box connected: the stagebox re-runs its handshake
by itself and is normally back within a few seconds.
`,ae=`# Trusting the console's certificate

The console serves its surface over HTTPS. It has to: no browser will speak HTTP/2 without
TLS, and HTTP/2 is what lets one tab hold every live meter, fader and stream the surface
displays over a single connection.

The certificate it serves is one it issued itself, signed by its own local authority. That
authority is not on the internet's list of the ones every browser already knows, so a
browser meeting the console for the first time says the connection is not private. Nothing
is wrong. The browser is telling you, correctly, that it has never been introduced.

This page is the introduction. It is one step per device, once.

## Why not a real certificate

A publicly-trusted certificate is issued to a **domain name**, by an authority that checks
you control that name — either by answering on port 80 from the public internet, or by
writing a record into the name's DNS zone. A mixing console on a show LAN has neither. It
has a hostname, an mDNS name, and whatever address the DHCP server handed it this morning.
There is no zone to answer in.

The second reason matters more on a show day. Public certificates expire in about ninety
days and are renewed automatically over the internet. A console in a truck with no uplink
would eventually boot with an expired certificate, and it would do it at the worst possible
moment, behind a browser error page nobody can read past. The console's own authority is
valid for ten years and renews its certificate locally, without asking anyone.

If a console is ever given a real DNS name in a zone with an API token, that trade changes
and is worth revisiting. Until then, this page is the cost, and it is paid once per device.

## The console itself is already done

When \`openmixer-web-ui\` is installed it issues the certificate **and** installs the
authority into that machine's own system trust store. A browser running on the console
never sees a warning. Uninstalling the package takes the authority back out again; the
certificate files stay, so reinstalling does not send you round every device a second time.

Everything below is for the *other* devices — the tablet at the desk, a phone on the wing,
a laptop in the truck.

**A device typing the address is not the only way in.** The console's own Help → About shows a
QR code for its address — scan it from a phone or tablet already sitting near a trusted screen
instead of typing an IP address off a truck floor. It opens the console directly. A device
meeting this console for the first time scans About's *second* QR instead, the one beside "New
device?": it opens this page's own address on the plain port, before anything is trusted.

## Get the certificate

Every console serves it, in plain HTTP, at a fixed address:

\`\`\`
http://<console>:8880/trust/
\`\`\`

That page carries the download and the same per-platform steps as this one, so you can
reach it from the device you are setting up without copying a file off a laptop.

The plain port exists for exactly this and serves nothing else — a device that trusts
nothing cannot use HTTPS to fetch the thing that would give it trust. Everything else on
that port redirects to the HTTPS origin.

The file itself:

\`\`\`
http://<console>:8880/trust/root.crt
\`\`\`

## Install it

### Linux

Fedora, RHEL and relatives:

\`\`\`sh
sudo cp openmixer-root.crt /etc/pki/ca-trust/source/anchors/
sudo update-ca-trust extract
\`\`\`

Debian, Ubuntu and relatives:

\`\`\`sh
sudo cp openmixer-root.crt /usr/local/share/ca-certificates/
sudo update-ca-certificates
\`\`\`

If the machine has openmixer installed, the console's own script does whichever of those
two applies, knows how to undo it, and is safe to run twice:

\`\`\`sh
sudo /usr/libexec/openmixer/anchor-local-ca.sh openmixer-root.crt
sudo /usr/libexec/openmixer/anchor-local-ca.sh --remove openmixer-root.crt
\`\`\`

### Chromium and Chrome

Nothing further on Linux, macOS or Windows — they read the operating system's store, so
the step above is the whole job. On Android, see below.

### Firefox

**Firefox keeps its own store and ignores the system one.** Installing the certificate for
the operating system changes nothing in Firefox, and the symptom is identical to not having
installed anything at all. Do one of these:

- Open \`about:config\`, accept the warning, and set \`security.enterprise_roots.enabled\` to
  \`true\`. Firefox then reads the system store and the step above starts working. Restart
  Firefox.
- Or import it directly: **Settings → Privacy & Security → Certificates → View
  Certificates → Authorities → Import…**, choose the file, and tick *Trust this CA to
  identify websites*.

### Windows

Double-click the file → **Install Certificate** → **Local Machine** → *Place all
certificates in the following store* → **Browse…** → **Trusted Root Certification
Authorities**. It must be that store; the one Windows offers by default will not work.
Restart the browser.

### macOS

Double-click the file to open Keychain Access and add it to the **System** keychain.

Then — and this is the step people miss — find it in the list, open it, expand **Trust**,
and set *When using this certificate* to **Always Trust**. An imported-but-untrusted root
fails exactly like no root at all.

### iOS and iPadOS

Open the trust page in Safari and tap the download; allow the profile. Then install it:
**Settings → General → VPN & Device Management → openmixer → Install**.

Then, separately: **Settings → General → About → Certificate Trust Settings**, and turn on
full trust for *openmixer console local CA*. The profile alone does nothing, and again the
symptom is indistinguishable from having skipped the whole page.

### Android

**Settings → Security & privacy → More security settings → Encryption & credentials →
Install a certificate → CA certificate**, accept the warning, and pick the downloaded file.
The exact path varies by vendor; searching the settings for *CA certificate* finds it.

It lands in the user store. Chrome honours it; some apps do not. That is Android's rule,
not the console's.

## The names the certificate covers

A browser checks the name you typed against a list inside the certificate, and refuses
anything not on it — even with the authority installed. The console puts the names it can
see at the moment it issues:

- \`localhost\`, \`127.0.0.1\` and \`::1\`
- its hostname, and its \`.local\` mDNS name
- its hostname under each domain its resolver searches (\`console.lan\`, if the DHCP server hands
  out a \`lan\` search domain)
- every non-loopback address it held when the certificate was issued

**The \`.local\` name is the one to teach people.** Addresses move with a DHCP lease; the
mDNS name does not.

If the console's address has changed since the certificate was issued, reaching it by the
new address warns again. Re-issuing fixes it and costs nobody a second trip round the
devices — they trust the *authority*, and the authority does not change:

\`\`\`sh
sudo rm /etc/openmixer/tls/console.crt /etc/openmixer/tls/console.key
sudo /usr/libexec/openmixer/issue-local-ca.sh /etc/openmixer/tls
sudo nginx -t && sudo systemctl reload nginx
\`\`\`

The reload is deliberate and is the operator's call: it drops every open connection, so
every surface re-dials at once. Do it between shows, not during one.

**\`nginx -t\` or the reload fails outright, \`cannot load certificate … Permission denied\`,
on a console whose certificate an older openmixer issued:** the older issuer minted the pair in a scratch
directory under \`/tmp\` and \`mv\`d it into place, and \`mv\` never relabels — the files kept
\`/tmp\`'s SELinux label instead of picking up \`/etc/openmixer/tls\`'s. Fixed issuers write
the certificates in place under \`/etc/openmixer/tls\` and relabel what they wrote as their
own last step, so a re-issue on an updated console does not hit this; on a console still
running the older issuer, or on files left behind from before the update:

\`\`\`sh
sudo restorecon -F /etc/openmixer/tls/*
\`\`\`

## If it still warns

| what you see | what it is |
|---|---|
| the warning names a different host than the one you typed | the name is not on the list above — use the \`.local\` name, or re-issue |
| Firefox warns, everything else is fine | Firefox's own store; see above |
| macOS or iOS still warns after importing | the second step — *Always Trust*, or *Certificate Trust Settings* |
| nothing loads at all, not even a warning | the network, not the certificate; the device cannot reach the console |
| \`nginx -t\`/reload fails, \`Permission denied\` loading the certificate | a stale SELinux label on a certificate an older openmixer issued — \`sudo restorecon -F /etc/openmixer/tls/*\` |

## Removing it

Reverse whichever step you followed. On Linux, \`anchor-local-ca.sh --remove\` does it. The
console removes its own when the package is uninstalled.
`,oe=`# Upgrading

## \`dnf upgrade\` does not restart the mixer

This is deliberate, and it is the single most important thing to know about upgrading a
live rig.

\`\`\`sh
sudo dnf upgrade openmixer openmixer-server openmixer-web-ui
\`\`\`

replaces the files on disk and the unit definitions, but the **running** engine keeps
serving the pre-upgrade code. The package's uninstall scriptlets use the plain systemd
user macros, not the restart-on-upgrade variants. A console mid-show is never bounced by
a package transaction.

Nothing changes until you restart the units yourself.

## Restarting after an upgrade

Pick a moment when silence is acceptable, then:

\`\`\`sh
systemctl --user restart openmixer-server
systemctl --user restart reac-pw     # if this rig drives a stagebox
\`\`\`

The source tree also carries \`scripts/deploy-live.sh\`, which gates the restart behind a
shadow boot of the newly-installed server against a **copy** of the rig's real session on
a spare port, a \`reac-pw\` capability check, and a post-restart health check. If you have
the checkout, prefer it — it catches an upgrade that cannot load this rig's session
*before* the live one goes down.

## Session and scene files across versions

Sessions, scenes, patches and channel configs are JSON files under the state directory
(see [state and session directories](../admin/state-and-sessions.md)). They are written
by the server and read back by the server; a version change does not rewrite them until
you save again.

Before an upgrade on a rig whose sessions matter, copy the state directory:

\`\`\`sh
cp -a ~/.local/state/openmixer ~/openmixer-state-$(date +%F)
\`\`\`

That is the whole backup. Restoring is a copy back with the units stopped.

## Configuration files are preserved

- \`/etc/openmixer/config.json\` is \`%config(noreplace)\`: your edited copy survives, and
  the package's new version lands beside it as \`.rpmnew\` if the shipped default changed.
- \`~/.config/reac-pw/\` is written by the mixer's own Setup screen and is not
  owned by any package, so no upgrade touches it.
- The nginx drop-in \`/etc/nginx/conf.d/openmixer-web-ui.conf\` **is** package-owned. If
  you edited the listen port or the upstream by hand, keep a copy — and reload nginx
  after an upgrade:

  \`\`\`sh
  sudo systemctl reload nginx
  \`\`\`

## After restarting, verify

\`\`\`sh
systemctl --user status openmixer-server reac-pw
curl -sk https://127.0.0.1:8443/health
getcap /usr/bin/reac-pw          # a reac-pw upgrade that lost its caps shows up here
\`\`\`

Then load your session and check that the sources you expect are present. A session
records the hardware it expected when it was saved, so a restore onto a rig missing a
box tells you what is absent instead of failing quietly.

## Downgrading

\`dnf downgrade\` on the same package set works and, like an upgrade, changes nothing
running until you restart. Sessions saved by a newer server are not guaranteed to load
into an older one — this is what the pre-upgrade copy of the state directory is for.
`,se=`# Talkback and test signals

The built-in signal sources live in the **Talkback** module. It is not one of the default
chips — add it from the header's **LAYOUTS** menu to put it on screen, or pop it into its
own window.

## The generators

![Layouts, Talkback](images/talkback-1.png)
*Talkback and the test generators: the oscillator and noise sources, and the talkback path into the buses.*

- An **oscillator** — sine, square, saw or triangle, with a frequency and a level.
- **White noise** and **pink noise**.

Each switches on as a real PipeWire source and gets a **Route to** picker, so you can send
it to any strip: a channel, a monitor, a talkback bus.

Because they are real sources they also appear in the [patchbay](patchbay.md), grouped
under "Talkback / Generators", so you can crosspoint them anywhere you can crosspoint
anything else.

## What to use them for

- **Ringing out a room** — pink noise into the PA, then work the
  [feedback suppression](fbs.md) ring-out mode, or notch by hand.
- **Checking a path** — a sine at a known level tells you immediately whether a wedge,
  a delay tower or a matrix output is actually connected.
- **Lining up a system** — pink noise and a measurement microphone.

Set a sensible level before you route anything. Full-scale pink noise into a PA is a
mistake you make once.

## Talkback

The talkback microphone is an ordinary input. Patch it into an input channel in the
[patchbay](patchbay.md) like any other microphone, then pick that channel as the **Mic route**
in the Talkback module: that channel is now the **talkback channel**. Only inputs are offered.

Who hears it is that channel's own routing: its sends to the monitor mixes, a wedge, the
in-ears, and its MAIN assign. The talk keys choose nothing; they open and close what the
channel already reaches.

### TALK and LATCH

- **TALK** opens talk while it is held and closes it when you let go.
- **LATCH** opens talk and keeps it open until you press it again. Pressing TALK while
  latched and letting go closes it too, so an open talk is always one press from closed.

While talk is closed the talkback channel is silent after its fader: at MAIN and in every
send, the pre-fader sends included, so a wedge on a PRE send does not hear the mic either.
Its PFL still works, so you can check the microphone in your ears without talking. The
channel's own MUTE is untouched: a channel you muted stays muted when talk opens.

While talk is open, a lit **TALK** shows in the header of every screen, so a latch left
open is never hidden.

A held TALK can never leave the microphone open on its own. If the tablet holding it goes
away, its connection drops, or it says nothing for 30 seconds, talk closes. A latched talk
has no time limit: it is your explicit choice and stays until it is pressed again.

Choosing a different talkback channel closes talk. Press again to talk on the new one.

On the X-Touch, **OPTION** is TALK (held) and **SHIFT + OPTION** latches; OPTION is lit
while talk is open.

### The dims

While talk is open the monitor output drops by the talkback monitor dim, −20 dB, so you
hear yourself over the mix. With the monitor's own DIM also on, the larger of the two cuts
applies; they never add up. MAIN can be dimmed too, by the talkback MAIN dim, which is off
(0 dB) unless a rig needs it, for example a talkback mic in front of the PA. Both dims take
whole dB from −40 to 0 and are kept with the session.

### MAIN

TALK never changes an assign. The talkback channel reaches the house only when it is
assigned to MAIN, and then a **MAIN** chip shows beside the keys.

## Do not leave it running

A generator is a real source and it stays on until switched off. It is worth a glance at
the Talkback chip before doors.
`,ce=`# The stagebox is not establishing

## Symptom

The box is powered and cabled, but the mixer shows no stagebox: no \`reac-capture\` device
band in the patchbay, no inputs, and discovery reports nothing.

## Work through these in order

### 1. Is the transport running at all?

\`\`\`sh
systemctl --user status reac-pw
journalctl --user -u reac-pw -n 100 --no-pager
\`\`\`

Two failures show up here immediately:

- **Missing configuration.** If \`~/.config/reac-pw/reac-pw.env\` declares no interface, or
  box, the unit fails fast with a message telling you to set it from **Setup → Adapters →
  REAC**. That is by design; configure it there rather than writing the file.
- **Missing capabilities.** The unit checks \`/usr/bin/reac-pw\` for \`cap_net_raw\` before
  it starts and refuses with an explicit message if it is gone. Confirm with
  \`getcap /usr/bin/reac-pw\` (expect \`cap_net_raw,cap_sys_nice=ep\`) and reinstall the
  \`reac-pw\` package if it is missing.

### 2. Is it the right interface, and is the interface right?

\`\`\`sh
ip -br link
\`\`\`

The REAC interface must be:

- the one physically cabled to the box — unplug it and watch which one loses carrier;
- **UP**, with carrier;
- **without an IP address**. REAC is raw Layer-2; addressing does nothing for it.

Then check what the mixer was told:

\`\`\`sh
cat ~/.config/reac-pw/reac-pw.env ~/.config/reac-pw/*.env
\`\`\`

\`REAC_LIVE_IFACE\` and \`REAC_TX_IFACE\` must both name that interface.

### 3. Is something else acting as master?

Exactly one master is allowed on a REAC segment. If a Roland desk is also on the wire
acting as master, or a second copy of the transport is running on the same interface, the
box cannot settle — the visible result is a box that never establishes, or one that
appears and disappears.

Take everything else off the segment and try again. See
[the single-master rule](../hardware/wiring-and-nic.md#the-single-master-rule).

### 4. Is the switch in the way?

The most reliable test is to remove the switch: run a **direct cable** from the REAC
interface to the box. If it establishes on a direct cable and not through the switch, the
switch is doing something to Layer-2 traffic it does not recognise, or the port is a
mirror destination. See [wiring](../hardware/wiring-and-nic.md).

### 5. Is more than one box transmitting?

Only one stagebox per segment is tracked: the first box to complete its handshake owns
the link and frames from any other box are ignored. If you have two boxes on one wire,
the second one will never appear.

Enable the transport's counters to see it:

\`\`\`sh
systemctl --user edit reac-pw     # [Service] Environment=REAC_DEBUG=1
systemctl --user restart reac-pw
journalctl --user -u reac-pw -f
\`\`\`

An **other-source** count climbing means a second box is transmitting.

### 6. Give it longer

A cold box can take a noticeable while to complete its handshake — a real desk holds a
cold box waiting for tens of seconds. If the log shows the box being recognised but never
granted, the dwell can be lengthened with \`REACPW_GRANT_DWELL_S\` (whole seconds); see
[the transport's knobs](../admin/env-vars.md#the-transports-knobs).

Try this only after the cabling and single-master checks. It is a knob for a box that
wants a longer wait, not a fix for a wiring fault.

### 7. Power-cycle the box

Last, and it does sometimes matter: power the box down, wait, power it up with the cable
already in place, and watch the log.

## If it establishes but sounds wrong

Then this page is done and you want
[granulated or stuttery box audio](granulated-audio.md).

## If it establishes but the inputs are wrong

Check what the transport RECOGNIZED, not what anyone declared: \`reac.box-model\` /
\`reac.box-width\` / \`reac.box-source\` on the \`reac-playback\` node (\`pw-dump | grep
reac.box\`), and the \`recognized box = …\` line in
\`journalctl --user -u reac-pw\`. The box's own declaration is
what sizes and numbers the inputs and \`REAC_BOX\` is ignored by the transport; a
\`reac.box-model\` of \`none\` means no box has declared itself yet, which is a wire or
link problem, never a configuration one. See
[supported boxes](../hardware/reac-boxes.md).
`,le=`# The clock-master card left its pro-audio profile

## Symptom

The desk was working. Someone opened the desktop's sound settings and picked a different
profile for the audio interface, or the desktop picked one for it at login. Some of the
interface's inputs and outputs are missing from the patchbay, MAIN or the cue output moved to
another pair of ports, and the warnings carry **"… is not in the pro-audio profile"** on the
clock.

## What is going on

The interface the console uses as its clock master needs its **pro-audio** profile: that is
the profile that publishes every one of its ports. A desktop sound panel offers stereo profiles
instead (analogue stereo output plus input, for example), and switching to one of them replaces
the card's ports with just two. The links on the old ports go with them.

## What the console does about it

- **At boot**, the console writes the clock master's profile into its own WirePlumber rules, so
  WirePlumber selects **pro-audio** for that card when it starts, whatever profile a desktop
  panel saved for it last time. Only the declared clock master is held this way; every other
  card keeps the profile you chose for it.
- **While it runs**, the console checks the clock master's profile every time it recomputes the
  clock, asks the card for **pro-audio** when it finds anything else, and keeps the warning up
  until the card reads back **pro-audio**.
- **MAIN and cue** heal onto the card's new ports while the profile is wrong, and return to the
  ports you routed them to once the card is back in **pro-audio**.

## What to do

1. Read the warning: it names the card and the profile it is in.
2. Wait a moment. In most cases the console has already asked for **pro-audio** and the warning
   clears by itself.
3. If it does not clear, open **Setup → Clock**. Under the clock reference, the card's line says
   which profile it is in, and the **Hold … in pro-audio** switch keeps the console asking for
   **pro-audio** on that card. Or set the card back yourself, in the desktop's sound settings or
   with \`pactl set-card-profile <card> pro-audio\`, and leave the desktop panel alone during a
   show. Switching a profile replaces the card's ports, so do it in a quiet moment.

![Setup, Clock: the clock master's profile and the pro-audio hold](../manual/images/clock-master-profile-1.png)
*Setup → Clock: the clock reference, the line that says the clock master is in pro-audio, and the hold switch beside it.*

4. Check MAIN in the patchbay once the warning clears; see
   [the main output is silent](silent-main.md) if it is not back on its ports.

## Related

- [Clocking and sample rate](../hardware/clocking-and-sample-rate.md) — how the clock master is
  chosen.
- [Xruns and driver election](xrun-driver-election.md) — the other way a card can take the clock
  away.
`,ue=`# Granulated or stuttery box audio

## Symptom

The stagebox establishes cleanly. Phantom power works. The meters look right. The audio
is **granular** — a fast, grainy stutter, as though every short block of sound were being
played twice or chopped.

It sounds exactly like a broken decoder. It is almost never a decoder.

There are two causes, and they produce the same sound.

## Cause 1: the segment changed rate without re-pacing the box

A stagebox runs at the pace its segment is clocked at, 44.1, 48 or 96 kHz, the rates a Roland
desk uses, and it follows the pace it is given. What granulates is a segment whose rate was
changed while the box was established without the segment being re-opened at the new pace: the
box keeps counting at the old one and the stream arrives torn. The console's REAC daemon re-opens
the segment on every rate change since version 0.4.5, so this is rare now, but a segment that
was already running when the daemon was upgraded can still be in that state.

### Check

Open the REAC clock panel. Each segment shows its pace and its box. Compare the pace with what
the box reports in the same panel; a mismatch is the fault.

### Fix

In the same panel, set the segment's rate again, to the value you want; the box re-paces in about
two seconds and the audio is clean. Everything is done with the console's controls; there is no
configuration file to edit and nothing to restart. If you want the graph itself at another rate,
that is the clock on the Setup page, and it is described in
[clocking and sample rate](../hardware/clocking-and-sample-rate.md).

## Cause 2: frames are arriving twice

A **mirrored** (SPAN / monitor) switch port delivers every frame twice — the real frame
and the mirror copy, in both directions. Every block of audio is then assembled twice, and
the result is the same granular stutter.

Nothing else looks wrong: the box establishes, phantom works, metering is correct. That is
what makes this one expensive to find.

### Check

Turn on the transport's counters:

\`\`\`sh
systemctl --user edit reac-pw
\`\`\`

\`\`\`ini
[Service]
Environment=REAC_DEBUG=1
\`\`\`

\`\`\`sh
systemctl --user restart reac-pw
journalctl --user -u reac-pw -f
\`\`\`

Roughly every two seconds it reports received, **duplicate**, other-source, bad and gap
counts. On a correctly-cabled interface the duplicate count is **zero**. Anything else
means duplicated delivery.

### Fix

Move the transport onto a **dedicated, non-mirrored** interface — a direct cable to the
box is the simplest correct topology — and set \`REAC_LIVE_IFACE\` / \`REAC_TX_IFACE\` in
**Setup → Adapters → REAC** to match.

The transport does drop byte-identical duplicate frames, and that guard is what makes a
mirrored link sound clean, so you may not hear the fault at all. **Do not rely on it.**
It is a robustness guard against any duplicated-delivery path; it is not a supported
topology, and it costs you the ability to tell a real duplicate from a wiring mistake. On
a correctly-cabled interface it does nothing.

Turn \`REAC_DEBUG\` off again when you are done.

## What it is not

Two things that have been suspected and cleared:

- **Not a decode bug.** Individual samples decode correctly; the fault is in how frames
  are assembled, not in how bytes are read.
- **Not the box misbehaving.** A stagebox sends each frame once, slaved to the master's
  clock. If you are seeing every frame twice, something between the box and the socket is
  duplicating it.

## Still granular?

Check the obvious in-graph causes before going further: another application fighting for
the device, a plugin chain running out of time (the telemetry panel's xrun counter will
show it), or a CPU governor pinned low. See
[xruns and driver election](xrun-driver-election.md).
`,de=`# Troubleshooting

One symptom per page. Find what you are hearing (or not hearing) and start there.

## No sound

- **[The main output is silent](silent-main.md)** — channels meter, the main meter
  moves, nothing comes out.
- **[The web UI cannot reach the server](web-ui-cannot-reach-server.md)** — the surface
  loads but says *Demo (offline)*, or nothing you touch has any effect.

## Bad sound

- **[Granulated or stuttery box audio](granulated-audio.md)** — a stagebox that
  establishes cleanly but sounds broken.
- **[Xruns and driver election](xrun-driver-election.md)** — clicks and dropouts,
  especially on a rig with an idle audio interface.
- **[The clock-master card left its pro-audio profile](clock-master-profile.md)** — ports
  missing after a desktop sound-settings profile switch.

## Missing things

- **[The stagebox is not establishing](box-not-establishing.md)** — no \`reac-capture\`,
  no box in the patchbay.
- **[The plugin catalog is empty](plugin-catalog-empty.md)** — the picker offers
  nothing.

## Bad state

- **[A poisoned autosave session](poisoned-autosave.md)** — the console comes back
  broken after every restart, and a fresh boot does not fix it.

## Before anything else

Three questions answer a surprising share of problems:

\`\`\`sh
systemctl --user status openmixer-server reac-pw   # is it running?
pw-metadata -n settings | grep clock                      # what rate is the graph at?
ip -br link                                               # is the REAC NIC up, without an address?
\`\`\`

And in the surface: the connection indicator in the header, and the **telemetry** panel's
xrun counter and sample rate.

See [logs](../admin/logs.md) for collecting a full diagnostic snapshot.
`,fe=`# The plugin catalog is empty

## Symptom

The plugin picker offers nothing, or a small fraction of what you expected. The rack and
the insert chains work but have nothing to insert.

The desk itself is unaffected: faders, EQ, gate, compressor, buses and routing are all
native and need no plugins at all.

## Cause 1: no LV2 plugins are installed

The catalog lists plugins that exist on the machine. A fresh install has none unless you
asked for them.

\`\`\`sh
sudo dnf install openmixer-plugins-live
systemctl --user restart openmixer-server
\`\`\`

Other curated sets are available (\`-live-extra\`, \`-studio\`, …); each is a meta-package
that pulls in the LV2 plugin RPMs it covers.

## Cause 2: the catalog data file is not being found

The catalog is a **committed data file** shipped inside the catalog package — not a scan
performed on your machine at start-up. The server resolves it relative to that package.

An explicit path overrides it:

- \`rig.catalog\` in \`/etc/openmixer/config.json\`
- the \`OPENMIXER_CATALOG\` environment variable

If either points somewhere that does not exist, you get an empty catalog. Check both, and
remove the override if you did not mean to set one.

\`\`\`sh
grep -n catalog /etc/openmixer/config.json
systemctl --user show-environment | grep OPENMIXER_CATALOG
\`\`\`

## Cause 3: the plugins are installed but not where LV2 looks

\`\`\`sh
lv2ls | head
echo "$LV2_PATH"
ls /usr/lib64/lv2
\`\`\`

\`lv2ls\` listing nothing while \`/usr/lib64/lv2\` has content means \`LV2_PATH\` is set to
something that excludes the system directory. Unset it, or include the system path.

Plugins installed outside the package manager — built by hand into \`~/.lv2\` — are visible
to \`lv2ls\` but are not in the shipped catalog, which lists a curated set. They are not
missing; they were never listed.

## Cause 4: it is a curated list, not everything you have

The catalog is deliberately curated: a chosen set, grouped by role, with a latency figure
per plugin so live-unsafe processing can be sorted or hidden. A plugin installed on the
machine but absent from the curated list will not appear.

This is a product decision, not a fault. The set is regenerated and reviewed when the
curation changes.

## Verifying

After a fix, restart the server and re-open the picker:

\`\`\`sh
systemctl --user restart openmixer-server
journalctl --user -u openmixer-server -n 50 --no-pager
\`\`\`

The catalog is loaded at start-up, so a plugin installed while the server is running will
not appear until it restarts.
`,pe=`# A poisoned autosave session

## Symptom

The console comes back **broken after every restart**, in the same way each time.
Restarting does not fix it. Sometimes nothing plays at all — every client connects, the
surface draws, and no audio moves anywhere.

The tell is the repetition. A one-off failure is a fault; a failure that survives every
restart is *state being restored*.

## Why it happens

The server continuously writes a **live autosave** of the console, and on start it
prefers that autosave over anything else. That is what makes a restart transparent
during a show.

It also means a console left in a bad state writes that bad state to disk, and the next
boot faithfully restores it. Two states are known to do real damage:

- **A persisted graph rate that flips the whole graph on boot** — the console restores a
  rate the hardware cannot serve, and the audio device wedges.
- **A main output pinned to a device profile that is not active**, or to a device that is
  no longer present — the mixer restores a route it cannot lay.

A wedged driver is not a quiet failure: with the graph's driver stalled, *no* client can
play, not just the mixer.

## Fix

Move the live autosave aside and boot clean. Do not delete it — it is evidence, and it
may contain a show you want to salvage.

\`\`\`sh
systemctl --user stop openmixer-server

cd ~/.local/state/openmixer/sessions          # or $XDG_STATE_HOME/openmixer/sessions
ls -la
mv autosave-live.json  autosave-live.broken-$(date +%F).json

systemctl --user start openmixer-server
\`\`\`

The exact filename follows the reserved id \`autosave-live\`; list the directory rather
than guessing. If the fault persists, move \`autosave-preload\` aside as well.

On the next start the server finds no live autosave, falls back to the most recent named
session, and if there is none, boots the configured rig fresh.

## Then rebuild deliberately

Load a **named** session — one you saved yourself, not an autosave — and check it before
you trust it:

- The graph rate, in the telemetry panel. It should be what the rig runs at, normally
  48000 with a stagebox.
- The main output route, in the patchbay's output routing row.
- That sound actually reaches the speakers.

Save it under a new name once it is right. That gives the server a clean named session
to fall back to next time.

## Preventing it

- **Save a known-good named session** for every rig, and re-save it whenever the rig
  changes. The fallback chain — live autosave, then the most recent named session, then a
  fresh rig — is only as good as the named session behind it.
- **Take a backup** before an upgrade or a rig change. See
  [backing up sessions](../admin/backup.md).
- **Do not leave the console in a broken state at the end of a night.** The autosave will
  remember it.

## Related

- [The main output is silent](silent-main.md) — if the restored route is the only thing
  wrong.
- [State and session directories](../admin/state-and-sessions.md) — what the two reserved
  autosave ids are and when each is written.
`,me=`# The main output is silent

## Symptom

Channels have signal. The channel meters move. The **main meter moves**. Nothing comes
out of the speakers or headphones.

The moving main meter is the important detail: it means the mix is being made and the
problem is on its way out of the desk, not inside it.

## Most likely cause: the main output is not routed to a live sink

The main mix has to be routed to a real PipeWire sink, and that route is stored by
**name**, not by whatever happened to be device number three last week.

Two things break it:

- **The sink is not there.** An interface that was unplugged, a USB card that
  re-enumerated, a Bluetooth device that disconnected.
- **The sink is there but its ports are not.** An audio interface presents different
  ports under different **profiles** — an RME running its pro-audio profile has
  completely different port names from the same card running plain analog stereo. A route
  saved against one profile refers to ports the other does not have.

openmixer follows the device's **active** profile when it lays routes, so a saved
\`…analog-stereo\` route on a card now running its pro profile is remapped rather than left
dangling. What it cannot do is invent a port: a device whose active profile has no
equivalent output at all is genuinely unroutable, and that is the case that stays silent.

### Fix

1. Open the **Patchbay** chip.
2. In the **output routing** row, find **Main**.
3. Re-pick the sink you actually want to hear.

If the sink you want is not in the list, the device is not presenting outputs. Check the
card's profile — for an interface with a pro/DAW profile, check whether the mixer is
looking at the profile you think it is — and check that the device is not being held by
another application.

## Second cause: something else owns the card

If another application has the output device, the mixer's route can be laid and still
produce nothing.

\`\`\`sh
pw-top
pw-link -l | grep -i <your device>
\`\`\`

The console takes exclusive control of the device sinks by default — severing every
non-mixer application link while leaving those applications visible in the patchbay for
manual patching. The preference is \`/patchbay/exclusive\` \`wanted\`, switched from Setup >
Patchbay; an application the operator marks \`leave-alone\` keeps its own route through the
takeover. On a shared desktop, switch it off there.

## Third cause: the obvious ones

Check them, in this order, because they are quick:

- **MAINS MUTE** or **ALL MUTE** in the header. They are panic buttons and they do not
  ask for confirmation.
- The **Main fader** itself, and the main mute.
- A **matrix** or **output insert** chain on the main output — a limiter with its
  threshold at the floor, a crossover routing to nothing.
- The physical amplifier or monitor.

## If the sinks are muted at the operating system after a restart

The desk keeps the house silent while the engine is down. Two hooks on the
\`openmixer-server\` unit do it: the stop hook mutes every sink the console was feeding
milliseconds after the process dies (it runs on a crash too), and the start hook gives
them back only after the console has answered and re-laid its routes.

So a house that is silent after a restart, with the console's own meters moving, is the
start hook reporting that it never got an answer. It leaves the sinks muted on purpose —
an unmuted sink with no console behind it plays whatever a browser tab is holding into
the room. It also says which sinks it is holding:

\`\`\`
journalctl --user -u openmixer-server -b | grep gig-safe
gig-safe: http://127.0.0.1:8800/health did not answer in 60 tries (up to 180s); sinks held muted: alsa_output.usb-RME_Babyface_Pro-00.pro-output-0
\`\`\`

The sinks are the symptom, not the fault: the console is not answering on the port the
hook asked. Find out why the console is down (\`systemctl --user status openmixer-server\`),
fix that, and restart the unit — the start hook unmutes on the first health poll that
answers. To hear something before then, unmute the named sink by hand:

\`\`\`
pactl set-sink-mute alsa_output.usb-RME_Babyface_Pro-00.pro-output-0 0
\`\`\`

Nothing is stopping the desk from starting either way: the hook's failure is recorded and
ignored, never propagated to the unit.

## If it started after a restart

A restart tears the PipeWire links down along with the processes. The mixer re-issues its
routes by name when it comes back, and an event-driven heal re-issues them again as ports
register, which covers a device that enumerates late. If Main is still silent a minute
after a restart, the route is not being *lost* — it is not resolvable. Go back to the top
of this page.

## If the console comes back broken after **every** restart

That is a different problem: see [a poisoned autosave session](poisoned-autosave.md).
`,he=`# The web UI cannot reach the server

## Symptom

The surface loads, draws a full console, and the connection indicator in the header reads
**Demo (offline)** — or *Disconnected*. Faders move on screen and nothing happens to the
audio.

*Demo (offline)* is a deliberate feature: with no server reachable, the surface falls back
to a simulated board so the controls can be learned. It is not an error message, which is
why it is easy to miss.

## The default arrangement

\`\`\`
browser ──▶ nginx :8443 (TLS, HTTP/2, the console's own local CA) ──▶ openmixer-server 127.0.0.1:8800
                │
                └── nginx :8880 (plain) — no API here, only a 302 to :8443 and the trust page
\`\`\`

nginx terminates TLS and HTTP/2 with a certificate the console issues itself; the upstream
to the server stays plain HTTP/1.1 on loopback (nginx does not proxy h2 upstream — the
multiplex is a browser↔nginx fact). nginx proxies \`/api/*\` (the REST entity API, including
its \`?watch=1\` SSE streams), \`/manual\`, \`/health\`, \`/telemetry\` and \`/patchbay/*\`
from the :8443 origin to the server. **There is no WebSocket and no \`/ws\`** — the surface's
live intake is \`/api\` SSE, over the same HTTPS connection as everything else. There is also
no separate \`/config\` discovery endpoint — the console's own port is \`/api/net/binding\`,
an entity like any other.

The :8880 listener is not a second copy of the API: it answers only the redirect to
\`https://<host>:8443/\` and \`/trust/root.crt\`, the root certificate, to a browser
that does not trust it yet — a browser needs a plain channel to fetch the thing that would
give it trust in the first place. **A 302 from :8880 is healthy** — treat it as one, not as
a failure.

## Use the https address

Open the console at **\`https://<host>:8443/\`**, never at a plain \`http://\` port of the server or of a development UI. The live panels each hold a \`?watch=1\` stream; over HTTP/2 they share one connection, but over plain HTTP/1.1 a browser opens at most six connections to one origin, so every panel past the sixth waits: meters stand still and the analyser draws no live trace, with nothing reporting a fault.

## Check in this order

### 1. Is the server running?

\`\`\`sh
systemctl --user status openmixer-server
curl -s http://127.0.0.1:8800/health
\`\`\`

Nothing on the loopback engine port means this page is done and the problem is the
service. Check [the journal](../admin/logs.md). (The port here is whatever \`web.port\`
resolves to for this console — see step 3; 8800 is this console's current value.)

### 2. Is nginx running and serving the HTTPS origin?

\`\`\`sh
sudo systemctl status nginx
sudo nginx -t
curl -sk -o /dev/null -w '%{http_code}\\n' https://127.0.0.1:8443/health   # through the proxy, expect 200
curl -sI http://127.0.0.1:8880/                                          # expect 302 to :8443 — this is healthy
\`\`\`

If the loopback engine answers \`/health\` but \`https://127.0.0.1:8443/health\` does not, the
drop-in is the problem — either nginx did not reload after an upgrade replaced it, the
certificate is missing (nginx refuses to start the TLS listener with no leaf/key), or the
upstream no longer matches the server's port.

Do **not** conclude the drop-in is broken from a 302 on :8880 — that plain listener never
serves the API; it only redirects and serves the trust page.

\`\`\`sh
grep -n listen /etc/nginx/conf.d/openmixer-web-ui.conf   # the two plain-listener paths
cat /etc/openmixer/nginx/upstream.conf                   # the port nginx proxies to
sudo openmixer-apply-port
\`\`\`

The upstream file is generated, not edited: \`%post\` writes it at install; after that, the
ONE step is \`sudo openmixer-apply-port\` — it regenerates the upstream from \`web.port\` in
\`/etc/openmixer/config.json\` (or the persisted Setup value, see step 3), moves the SELinux
port label, and reloads nginx. No unit does any part of this: \`openmixer-server.service\` is
a \`--user\` unit and cannot write \`/etc/openmixer\` or call \`semanage\`, so
\`systemctl reload nginx\` alone reloads the OLD upstream. If the file names the wrong port
after running it, the config file is where to fix it.

### 3. Did someone move the server's port?

The server's port is runtime configuration. The layers a shell script can see, and the
order \`openmixer-apply-port\` walks (via \`openmixer-config-port.sh\`):

\`\`\`
port of <state-dir>/network-settings.json  >  OPENMIXER_WEB_PORT  >  web.port of config.json  >  built-in default
\`\`\`

A value persisted through **Setup → Network** — a flat \`{host, port}\` document at
\`<state-dir>/network-settings.json\` — outranks everything else, which is the classic way
for a rig to end up with a server on a port the nginx upstream does not know about.

\`\`\`sh
curl -sk https://127.0.0.1:8443/api/net/binding # what the server thinks its port is, through the proxy
cat /etc/openmixer/config.json                  # the baseline layer, "web": {"port": ...}
cat ~/.local/state/openmixer/network-settings.json 2>/dev/null   # the persisted Setup layer, if any
\`\`\`

If the persisted port is wrong, fix it from **Setup → Network** — or stop the server,
delete that file, and start again to fall back to the config-file/default layers.

Whatever the server's port ends up as, \`sudo openmixer-apply-port\` derives the nginx upstream
from the same layers the server itself resolves, persisted Setup value included — it reads
\`<state-dir>/network-settings.json\` in the operator's own session, the same file Setup →
Network writes. Run without that session (a root shell with a different \`$HOME\`), and with
neither \`--state-dir\` nor \`OPENMIXER_STATE_DIR\`, it prints a warning and falls through to
\`config.json\`, which is the deployment's own baseline for exactly that caller — pass
\`--state-dir <console user's XDG state dir>\` to honour a port set from Setup → Network.
Under SELinux there is a second half to it: the new port needs \`http_port_t\`, because the
console's \`httpd_can_network_relay\` grant only reaches labelled ports —
\`openmixer-apply-port\` labels the resolved port and drops whichever port it labelled last,
so a port moved more than once does not leave stale labels behind.

### 4. Firewall

\`\`\`sh
sudo firewall-cmd --list-ports
\`\`\`

**8880** and **8443** should both be open — the package opens them at install. The loopback
engine port (8800 above, 8080 by default) does not need to be, and should not be: nothing
proxies to it from outside the host, and it carries no TLS.

### 5. Certificate trust

If nginx serves \`/health\` locally (step 2) but a browser on another device shows a
certificate warning or refuses to connect, the device has not installed the console's root
certificate. Fetch it from the plain listener and install it per platform (Firefox and iOS
need a second step beyond "import" — see the console's own trust page):

\`\`\`sh
curl -s http://<rig>:8880/trust/root.crt -o openmixer-root.crt
\`\`\`

### 6. Is it the right host?

Opening the surface by IP from a tablet works; opening it from a machine that cannot
route to the rig does not. Check that the browser and the rig are on the same network and
that you are using the rig's address, not \`localhost\`.

## A red lamp during a restart is normal — up to 30 seconds

After a console restart (a deploy, an upgrade) the connection indicator goes red for up to
30 seconds while it retries — nginx briefly has nowhere to proxy to while the server process
comes back up — and then clears on its own, with no reload: the surface keeps trying to
reconnect on its own, waiting a little longer between attempts each time rather than giving
up. If it does not come back on its own within a minute or so, reload the page and work
through the steps above.

## Quick end-to-end test

From the machine running the browser:

\`\`\`sh
curl -sk https://<rig>:8443/health
curl -sk https://<rig>:8443/api/net/binding
\`\`\`

Both answering 200 means the surface should connect. If it still does not, reload the page —
a stale tab holds a stale connection — and check the browser console.
`,ge=`# Xruns and driver election

## Symptom

Clicks, ticks and short dropouts. The **xrun counter** in the surface's telemetry panel
climbs. Often worse on a rig that has an audio interface plugged in but unused.

## What a driver is, and why it matters

Every PipeWire graph has one node acting as its **driver**: the node whose clock the whole
graph follows. Every other node runs to that node's cadence.

The election is automatic, and it does not know which device you care about. A capture
device that is present but doing nothing can be elected the driver, and then the entire
console — including playback — is being timed by a device with no reason to be timely.
That produces exactly this symptom.

## Check which node is driving

\`\`\`sh
pw-top
\`\`\`

The driver is at the top of each group. Look for a device you are *not* using appearing
there, and for the xrun columns.

## Fix: get the idle device out of the way

The clean solution is for the device that actually carries your audio to drive the graph.
Options, in order of preference:

1. **Unplug or disable the unused interface.** If nothing needs it, this ends the
   problem.
2. **Suspend the unused node.** Suspending an idle capture device stops it being a
   candidate; the playback side then drives.
   \`\`\`sh
   pw-cli list-objects Node | grep -i node.name    # find the offender's name
   \`\`\`
   WirePlumber's device configuration is where to make this permanent for a given card.
3. **Set an explicit profile** on the interface so the ports you do not use are not
   presented at all. On a card with a pro/DAW profile, choosing it deliberately usually
   removes a pile of unused endpoints.

## Fix: give the graph enough time

If the driver is right and xruns persist, the graph is running out of time rather than
being mistimed.

- **Quantum.** The telemetry panel reports the buffer quantum. A larger quantum buys
  headroom at the cost of latency.
  \`\`\`
  # ~/.config/pipewire/pipewire.conf.d/20-quantum.conf
  context.properties = {
      default.clock.quantum     = 1024
      default.clock.min-quantum = 256
  }
  \`\`\`
- **Plugin load.** The per-channel, per-plugin latency breakdown in telemetry shows where
  the time goes, and channel latency badges turn hot when a path runs long. A single
  expensive plugin on many channels is the usual answer.
- **CPU governor.** A laptop on a power-saving governor will xrun under load that a
  performance governor handles without effort.
- **Real-time scheduling.** PipeWire needs it. If the session has no real-time limits the
  whole graph is at the mercy of the scheduler.

## Fix: stop the contention

Another application fighting the mixer for the same card produces periodic dropouts that
look like xruns. The console can take exclusive control of the device sinks — severing
every non-mixer application link, while those applications stay visible in the patchbay
for manual patching. It is opt-in; see
[environment variables](../admin/env-vars.md#engine-behaviour).

## If it is a stagebox that sounds wrong rather than the whole graph

Xruns make everything click. A stagebox that sounds granular while the rest of the graph
is clean is a different fault: see
[granulated or stuttery box audio](granulated-audio.md).
`,_e=``+new URL(`clock-master-profile-1.bt5Lof1Q.png`,import.meta.url).href,ve=``+new URL(`talkback-1.jmcw2SEm.png`,import.meta.url).href,ye={name:`@openmixer/manual`,version:`0.3.0`,private:!0,type:`module`,license:`GPL-3.0-or-later`,author:`Pau Aliagas <linuxnow@gmail.com>`,description:`The public OpenMixer manual as a Nuxt layer: its pages, their renderer and their routes, extended by the site and by the console's /help/ build.`,main:`./nuxt.config.ts`,dependencies:{"markdown-it":`^14.1.0`}},be={fromLayer:`This page is part of the public OpenMixer manual, version {version}.`,notTranslated:`This page is not translated yet; it is shown in English.`},xe={fromLayer:`Aquesta pàgina forma part del manual públic d'OpenMixer, versió {version}.`,notTranslated:`Aquesta pàgina encara no està traduïda; es mostra en anglès.`},Se=ye.version,Ce={en:be,ca:xe},we=Object.assign({"../../content/en/hardware/clocking-and-sample-rate.md":h,"../../content/en/hardware/index.md":g,"../../content/en/hardware/reac-boxes.md":_,"../../content/en/hardware/wiring-and-nic.md":v,"../../content/en/install/first-boot.md":y,"../../content/en/install/first-session.md":ee,"../../content/en/install/image.md":te,"../../content/en/install/index.md":ne,"../../content/en/install/packages.md":re,"../../content/en/install/services.md":ie,"../../content/en/install/trust-the-console.md":ae,"../../content/en/install/upgrading.md":oe,"../../content/en/manual/talkback.md":se,"../../content/en/troubleshooting/box-not-establishing.md":ce,"../../content/en/troubleshooting/clock-master-profile.md":le,"../../content/en/troubleshooting/granulated-audio.md":ue,"../../content/en/troubleshooting/index.md":de,"../../content/en/troubleshooting/plugin-catalog-empty.md":fe,"../../content/en/troubleshooting/poisoned-autosave.md":pe,"../../content/en/troubleshooting/silent-main.md":me,"../../content/en/troubleshooting/web-ui-cannot-reach-server.md":he,"../../content/en/troubleshooting/xrun-driver-election.md":ge}),Te=Object.assign({"../../content/en/manual/images/clock-master-profile-1.png":_e,"../../content/en/manual/images/talkback-1.png":ve});function Ee(e){let t=e.slice(e.indexOf(`/content/`)+9),n=t.indexOf(`/`);return[t.slice(0,n),t.slice(n+1)]}function De(e){let t=e.replace(/\.md$/,``).replace(/(^|\/)index$/,``);return`/docs${t===``?``:`/${t}`}`}function Oe(e,t,n){let r=n.split(`/`).slice(0,-1).join(`/`);return e.replace(/(!\[[^\]]*\]\()([^)\s]+)/g,(e,n,i)=>{if(/^(https?:|data:|\/)/.test(i))return e;let a=r===``?[]:r.split(`/`);for(let e of i.split(`/`))e===`..`?a.pop():e!==`.`&&e!==``&&a.push(e);let o=Te[`../../content/${t}/${a.join(`/`)}`],s=Te[`../../content/en/${a.join(`/`)}`],c=o??s;return c?`${n}${c}`:e})}function ke(e,t){return/^#\s+(.+)$/m.exec(e)?.[1]?.trim()??t.replace(/\.md$/,``)}var b=new Map;for(let[e,t]of Object.entries(we)){let[n,r]=Ee(e);b.has(n)||b.set(n,new Map),b.get(n).set(r,t)}var Ae=[...b.get(`en`)?.keys()??[]].sort();function je(e,t=`en`){let n=b.get(`en`)?.get(e);if(n===void 0)return;let r=b.get(t)?.get(e),i=r===void 0?`en`:t,a=r??n;return{docPath:e,route:De(e),locale:i,fallback:r===void 0&&t!==`en`,title:ke(a,e),source:Oe(a,i,e)}}function Me(e,t){let n=e.replace(/\/+$/,``),r=Ae.find(e=>De(e)===n);return r===void 0?void 0:je(r,t)}function Ne(e,t=`en`){return Ce[t]?.[e]??Ce.en?.[e]??e}var Pe={};function Fe(e){let t=Pe[e];if(t)return t;t=Pe[e]=[];for(let e=0;e<128;e++){let n=String.fromCharCode(e);t.push(n)}for(let n=0;n<e.length;n++){let r=e.charCodeAt(n);t[r]=`%`+(`0`+r.toString(16).toUpperCase()).slice(-2)}return t}function x(e,t){typeof t!=`string`&&(t=x.defaultChars);let n=Fe(t);return e.replace(/(%[a-f0-9]{2})+/gi,function(e){let t=``;for(let r=0,i=e.length;r<i;r+=3){let a=parseInt(e.slice(r+1,r+3),16);if(a<128){t+=n[a];continue}if((a&224)==192&&r+3<i){let n=parseInt(e.slice(r+4,r+6),16);if((n&192)==128){let e=a<<6&1984|n&63;t+=e<128?`��`:String.fromCharCode(e),r+=3;continue}}if((a&240)==224&&r+6<i){let n=parseInt(e.slice(r+4,r+6),16),i=parseInt(e.slice(r+7,r+9),16);if((n&192)==128&&(i&192)==128){let e=a<<12&61440|n<<6&4032|i&63;t+=e<2048||e>=55296&&e<=57343?`���`:String.fromCharCode(e),r+=6;continue}}if((a&248)==240&&r+9<i){let n=parseInt(e.slice(r+4,r+6),16),i=parseInt(e.slice(r+7,r+9),16),o=parseInt(e.slice(r+10,r+12),16);if((n&192)==128&&(i&192)==128&&(o&192)==128){let e=a<<18&1835008|n<<12&258048|i<<6&4032|o&63;e<65536||e>1114111?t+=`����`:(e-=65536,t+=String.fromCharCode(55296+(e>>10),56320+(e&1023))),r+=9;continue}}t+=`�`}return t})}x.defaultChars=`;/?:@&=+$,#`,x.componentChars=``;var Ie={};function Le(e){let t=Ie[e];if(t)return t;t=Ie[e]=[];for(let e=0;e<128;e++){let n=String.fromCharCode(e);/^[0-9a-z]$/i.test(n)?t.push(n):t.push(`%`+(`0`+e.toString(16).toUpperCase()).slice(-2))}for(let n=0;n<e.length;n++)t[e.charCodeAt(n)]=e[n];return t}function S(e,t,n){typeof t!=`string`&&(n=t,t=S.defaultChars),n===void 0&&(n=!0);let r=Le(t),i=``;for(let t=0,a=e.length;t<a;t++){let o=e.charCodeAt(t);if(n&&o===37&&t+2<a&&/^[0-9a-f]{2}$/i.test(e.slice(t+1,t+3))){i+=e.slice(t,t+3),t+=2;continue}if(o<128){i+=r[o];continue}if(o>=55296&&o<=57343){if(o>=55296&&o<=56319&&t+1<a){let n=e.charCodeAt(t+1);if(n>=56320&&n<=57343){i+=encodeURIComponent(e[t]+e[t+1]),t++;continue}}i+=`%EF%BF%BD`;continue}i+=encodeURIComponent(e[t])}return i}S.defaultChars=`;/?:@&=+$,-_.!~*'()#`,S.componentChars=`-_.!~*'()`;function Re(e){let t=``;return t+=e.protocol||``,t+=e.slashes?`//`:``,t+=e.auth?e.auth+`@`:``,e.hostname&&e.hostname.indexOf(`:`)!==-1?t+=`[`+e.hostname+`]`:t+=e.hostname||``,t+=e.port?`:`+e.port:``,t+=e.pathname||``,t+=e.search||``,t+=e.hash||``,t}function C(){this.protocol=null,this.slashes=null,this.auth=null,this.port=null,this.hostname=null,this.hash=null,this.search=null,this.pathname=null}var ze=/^([a-z0-9.+-]+:)/i,Be=/:[0-9]*$/,Ve=/^(\/\/?(?!\/)[^\?\s]*)(\?[^\s]*)?$/,He=[`%`,`/`,`?`,`;`,`#`,`'`,`{`,`}`,`|`,`\\`,`^`,"`",`<`,`>`,`"`,"`",` `,`\r`,`
`,`	`],Ue=[`/`,`?`,`#`],We=255,Ge=/^[+a-z0-9A-Z_-]{0,63}$/,Ke=/^([+a-z0-9A-Z_-]{0,63})(.*)$/,qe={javascript:!0,"javascript:":!0},Je={http:!0,https:!0,ftp:!0,gopher:!0,file:!0,"http:":!0,"https:":!0,"ftp:":!0,"gopher:":!0,"file:":!0};function Ye(e,t){if(e&&e instanceof C)return e;let n=new C;return n.parse(e,t),n}C.prototype.parse=function(e,t){let n,r,i,a=e;if(a=a.trim(),!t&&e.split(`#`).length===1){let e=Ve.exec(a);if(e)return this.pathname=e[1],e[2]&&(this.search=e[2]),this}let o=ze.exec(a);if(o&&(o=o[0],n=o.toLowerCase(),this.protocol=o,a=a.substr(o.length)),(t||o||a.match(/^\/\/[^@\/]+@[^@\/]+/))&&(i=a.substr(0,2)===`//`,i&&!(o&&qe[o])&&(a=a.substr(2),this.slashes=!0)),!qe[o]&&(i||o&&!Je[o])){let e=-1;for(let t=0;t<Ue.length;t++)r=a.indexOf(Ue[t]),r!==-1&&(e===-1||r<e)&&(e=r);let t,n;n=e===-1?a.lastIndexOf(`@`):a.lastIndexOf(`@`,e),n!==-1&&(t=a.slice(0,n),a=a.slice(n+1),this.auth=t),e=-1;for(let t=0;t<He.length;t++)r=a.indexOf(He[t]),r!==-1&&(e===-1||r<e)&&(e=r);e===-1&&(e=a.length),a[e-1]===`:`&&e--;let i=a.slice(0,e);a=a.slice(e),this.parseHost(i),this.hostname=this.hostname||``;let o=this.hostname[0]===`[`&&this.hostname[this.hostname.length-1]===`]`;if(!o){let e=this.hostname.split(/\./);for(let t=0,n=e.length;t<n;t++){let n=e[t];if(n&&!n.match(Ge)){let r=``;for(let e=0,t=n.length;e<t;e++)n.charCodeAt(e)>127?r+=`x`:r+=n[e];if(!r.match(Ge)){let r=e.slice(0,t),i=e.slice(t+1),o=n.match(Ke);o&&(r.push(o[1]),i.unshift(o[2])),i.length&&(a=i.join(`.`)+a),this.hostname=r.join(`.`);break}}}}this.hostname.length>We&&(this.hostname=``),o&&(this.hostname=this.hostname.substr(1,this.hostname.length-2))}let s=a.indexOf(`#`);s!==-1&&(this.hash=a.substr(s),a=a.slice(0,s));let c=a.indexOf(`?`);return c!==-1&&(this.search=a.substr(c),a=a.slice(0,c)),a&&(this.pathname=a),Je[n]&&this.hostname&&!this.pathname&&(this.pathname=``),this},C.prototype.parseHost=function(e){let t=Be.exec(e);t&&(t=t[0],t!==`:`&&(this.port=t.substr(1)),e=e.substr(0,e.length-t.length)),e&&(this.hostname=e)};var Xe=e({decode:()=>x,encode:()=>S,format:()=>Re,parse:()=>Ye}),Ze=/[\0-\uD7FF\uE000-\uFFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/,Qe=/[\0-\x1F\x7F-\x9F]/,$e=/[\xAD\u0600-\u0605\u061C\u06DD\u070F\u0890\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB]|\uD804[\uDCBD\uDCCD]|\uD80D[\uDC30-\uDC3F]|\uD82F[\uDCA0-\uDCA3]|\uD834[\uDD73-\uDD7A]|\uDB40[\uDC01\uDC20-\uDC7F]/,et=/[!-#%-\*,-\/:;\?@\[-\]_\{\}\xA1\xA7\xAB\xB6\xB7\xBB\xBF\u037E\u0387\u055A-\u055F\u0589\u058A\u05BE\u05C0\u05C3\u05C6\u05F3\u05F4\u0609\u060A\u060C\u060D\u061B\u061D-\u061F\u066A-\u066D\u06D4\u0700-\u070D\u07F7-\u07F9\u0830-\u083E\u085E\u0964\u0965\u0970\u09FD\u0A76\u0AF0\u0C77\u0C84\u0DF4\u0E4F\u0E5A\u0E5B\u0F04-\u0F12\u0F14\u0F3A-\u0F3D\u0F85\u0FD0-\u0FD4\u0FD9\u0FDA\u104A-\u104F\u10FB\u1360-\u1368\u1400\u166E\u169B\u169C\u16EB-\u16ED\u1735\u1736\u17D4-\u17D6\u17D8-\u17DA\u1800-\u180A\u1944\u1945\u1A1E\u1A1F\u1AA0-\u1AA6\u1AA8-\u1AAD\u1B5A-\u1B60\u1B7D\u1B7E\u1BFC-\u1BFF\u1C3B-\u1C3F\u1C7E\u1C7F\u1CC0-\u1CC7\u1CD3\u2010-\u2027\u2030-\u2043\u2045-\u2051\u2053-\u205E\u207D\u207E\u208D\u208E\u2308-\u230B\u2329\u232A\u2768-\u2775\u27C5\u27C6\u27E6-\u27EF\u2983-\u2998\u29D8-\u29DB\u29FC\u29FD\u2CF9-\u2CFC\u2CFE\u2CFF\u2D70\u2E00-\u2E2E\u2E30-\u2E4F\u2E52-\u2E5D\u3001-\u3003\u3008-\u3011\u3014-\u301F\u3030\u303D\u30A0\u30FB\uA4FE\uA4FF\uA60D-\uA60F\uA673\uA67E\uA6F2-\uA6F7\uA874-\uA877\uA8CE\uA8CF\uA8F8-\uA8FA\uA8FC\uA92E\uA92F\uA95F\uA9C1-\uA9CD\uA9DE\uA9DF\uAA5C-\uAA5F\uAADE\uAADF\uAAF0\uAAF1\uABEB\uFD3E\uFD3F\uFE10-\uFE19\uFE30-\uFE52\uFE54-\uFE61\uFE63\uFE68\uFE6A\uFE6B\uFF01-\uFF03\uFF05-\uFF0A\uFF0C-\uFF0F\uFF1A\uFF1B\uFF1F\uFF20\uFF3B-\uFF3D\uFF3F\uFF5B\uFF5D\uFF5F-\uFF65]|\uD800[\uDD00-\uDD02\uDF9F\uDFD0]|\uD801\uDD6F|\uD802[\uDC57\uDD1F\uDD3F\uDE50-\uDE58\uDE7F\uDEF0-\uDEF6\uDF39-\uDF3F\uDF99-\uDF9C]|\uD803[\uDEAD\uDF55-\uDF59\uDF86-\uDF89]|\uD804[\uDC47-\uDC4D\uDCBB\uDCBC\uDCBE-\uDCC1\uDD40-\uDD43\uDD74\uDD75\uDDC5-\uDDC8\uDDCD\uDDDB\uDDDD-\uDDDF\uDE38-\uDE3D\uDEA9]|\uD805[\uDC4B-\uDC4F\uDC5A\uDC5B\uDC5D\uDCC6\uDDC1-\uDDD7\uDE41-\uDE43\uDE60-\uDE6C\uDEB9\uDF3C-\uDF3E]|\uD806[\uDC3B\uDD44-\uDD46\uDDE2\uDE3F-\uDE46\uDE9A-\uDE9C\uDE9E-\uDEA2\uDF00-\uDF09]|\uD807[\uDC41-\uDC45\uDC70\uDC71\uDEF7\uDEF8\uDF43-\uDF4F\uDFFF]|\uD809[\uDC70-\uDC74]|\uD80B[\uDFF1\uDFF2]|\uD81A[\uDE6E\uDE6F\uDEF5\uDF37-\uDF3B\uDF44]|\uD81B[\uDE97-\uDE9A\uDFE2]|\uD82F\uDC9F|\uD836[\uDE87-\uDE8B]|\uD83A[\uDD5E\uDD5F]/,tt=/[\$\+<->\^`\|~\xA2-\xA6\xA8\xA9\xAC\xAE-\xB1\xB4\xB8\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u02FF\u0375\u0384\u0385\u03F6\u0482\u058D-\u058F\u0606-\u0608\u060B\u060E\u060F\u06DE\u06E9\u06FD\u06FE\u07F6\u07FE\u07FF\u0888\u09F2\u09F3\u09FA\u09FB\u0AF1\u0B70\u0BF3-\u0BFA\u0C7F\u0D4F\u0D79\u0E3F\u0F01-\u0F03\u0F13\u0F15-\u0F17\u0F1A-\u0F1F\u0F34\u0F36\u0F38\u0FBE-\u0FC5\u0FC7-\u0FCC\u0FCE\u0FCF\u0FD5-\u0FD8\u109E\u109F\u1390-\u1399\u166D\u17DB\u1940\u19DE-\u19FF\u1B61-\u1B6A\u1B74-\u1B7C\u1FBD\u1FBF-\u1FC1\u1FCD-\u1FCF\u1FDD-\u1FDF\u1FED-\u1FEF\u1FFD\u1FFE\u2044\u2052\u207A-\u207C\u208A-\u208C\u20A0-\u20C0\u2100\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A\u218B\u2190-\u2307\u230C-\u2328\u232B-\u2426\u2440-\u244A\u249C-\u24E9\u2500-\u2767\u2794-\u27C4\u27C7-\u27E5\u27F0-\u2982\u2999-\u29D7\u29DC-\u29FB\u29FE-\u2B73\u2B76-\u2B95\u2B97-\u2BFF\u2CE5-\u2CEA\u2E50\u2E51\u2E80-\u2E99\u2E9B-\u2EF3\u2F00-\u2FD5\u2FF0-\u2FFF\u3004\u3012\u3013\u3020\u3036\u3037\u303E\u303F\u309B\u309C\u3190\u3191\u3196-\u319F\u31C0-\u31E3\u31EF\u3200-\u321E\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA490-\uA4C6\uA700-\uA716\uA720\uA721\uA789\uA78A\uA828-\uA82B\uA836-\uA839\uAA77-\uAA79\uAB5B\uAB6A\uAB6B\uFB29\uFBB2-\uFBC2\uFD40-\uFD4F\uFDCF\uFDFC-\uFDFF\uFE62\uFE64-\uFE66\uFE69\uFF04\uFF0B\uFF1C-\uFF1E\uFF3E\uFF40\uFF5C\uFF5E\uFFE0-\uFFE6\uFFE8-\uFFEE\uFFFC\uFFFD]|\uD800[\uDD37-\uDD3F\uDD79-\uDD89\uDD8C-\uDD8E\uDD90-\uDD9C\uDDA0\uDDD0-\uDDFC]|\uD802[\uDC77\uDC78\uDEC8]|\uD805\uDF3F|\uD807[\uDFD5-\uDFF1]|\uD81A[\uDF3C-\uDF3F\uDF45]|\uD82F\uDC9C|\uD833[\uDF50-\uDFC3]|\uD834[\uDC00-\uDCF5\uDD00-\uDD26\uDD29-\uDD64\uDD6A-\uDD6C\uDD83\uDD84\uDD8C-\uDDA9\uDDAE-\uDDEA\uDE00-\uDE41\uDE45\uDF00-\uDF56]|\uD835[\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3]|\uD836[\uDC00-\uDDFF\uDE37-\uDE3A\uDE6D-\uDE74\uDE76-\uDE83\uDE85\uDE86]|\uD838[\uDD4F\uDEFF]|\uD83B[\uDCAC\uDCB0\uDD2E\uDEF0\uDEF1]|\uD83C[\uDC00-\uDC2B\uDC30-\uDC93\uDCA0-\uDCAE\uDCB1-\uDCBF\uDCC1-\uDCCF\uDCD1-\uDCF5\uDD0D-\uDDAD\uDDE6-\uDE02\uDE10-\uDE3B\uDE40-\uDE48\uDE50\uDE51\uDE60-\uDE65\uDF00-\uDFFF]|\uD83D[\uDC00-\uDED7\uDEDC-\uDEEC\uDEF0-\uDEFC\uDF00-\uDF76\uDF7B-\uDFD9\uDFE0-\uDFEB\uDFF0]|\uD83E[\uDC00-\uDC0B\uDC10-\uDC47\uDC50-\uDC59\uDC60-\uDC87\uDC90-\uDCAD\uDCB0\uDCB1\uDD00-\uDE53\uDE60-\uDE6D\uDE70-\uDE7C\uDE80-\uDE88\uDE90-\uDEBD\uDEBF-\uDEC5\uDECE-\uDEDB\uDEE0-\uDEE8\uDEF0-\uDEF8\uDF00-\uDF92\uDF94-\uDFCA]/,nt=/[ \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/,rt=e({Any:()=>Ze,Cc:()=>Qe,Cf:()=>$e,P:()=>et,S:()=>tt,Z:()=>nt}),it=new Uint16Array(`ᵁ<Õıʊҝջאٵ۞ޢߖࠏ੊ઑඡ๭༉༦჊ረዡᐕᒝᓃᓟᔥ\0\0\0\0\0\0ᕫᛍᦍᰒᷝ὾⁠↰⊍⏀⏻⑂⠤⤒ⴈ⹈⿎〖㊺㘹㞬㣾㨨㩱㫠㬮ࠀEMabcfglmnoprstu\\bfms¦³¹ÈÏlig耻Æ䃆P耻&䀦cute耻Á䃁reve;䄂Āiyx}rc耻Â䃂;䐐r;쀀𝔄rave耻À䃀pha;䎑acr;䄀d;橓Āgp¡on;䄄f;쀀𝔸plyFunction;恡ing耻Å䃅Ācs¾Ãr;쀀𝒜ign;扔ilde耻Ã䃃ml耻Ä䃄ЀaceforsuåûþėĜĢħĪĀcrêòkslash;或Ŷöø;櫧ed;挆y;䐑ƀcrtąċĔause;戵noullis;愬a;䎒r;쀀𝔅pf;쀀𝔹eve;䋘còēmpeq;扎܀HOacdefhilorsuōőŖƀƞƢƵƷƺǜȕɳɸɾcy;䐧PY耻©䂩ƀcpyŝŢźute;䄆Ā;iŧŨ拒talDifferentialD;慅leys;愭ȀaeioƉƎƔƘron;䄌dil耻Ç䃇rc;䄈nint;戰ot;䄊ĀdnƧƭilla;䂸terDot;䂷òſi;䎧rcleȀDMPTǇǋǑǖot;抙inus;抖lus;投imes;抗oĀcsǢǸkwiseContourIntegral;戲eCurlyĀDQȃȏoubleQuote;思uote;怙ȀlnpuȞȨɇɕonĀ;eȥȦ户;橴ƀgitȯȶȺruent;扡nt;戯ourIntegral;戮ĀfrɌɎ;愂oduct;成nterClockwiseContourIntegral;戳oss;樯cr;쀀𝒞pĀ;Cʄʅ拓ap;才րDJSZacefiosʠʬʰʴʸˋ˗ˡ˦̳ҍĀ;oŹʥtrahd;椑cy;䐂cy;䐅cy;䐏ƀgrsʿ˄ˇger;怡r;憡hv;櫤Āayː˕ron;䄎;䐔lĀ;t˝˞戇a;䎔r;쀀𝔇Āaf˫̧Ācm˰̢riticalȀADGT̖̜̀̆cute;䂴oŴ̋̍;䋙bleAcute;䋝rave;䁠ilde;䋜ond;拄ferentialD;慆Ѱ̽\0\0\0͔͂\0Ѕf;쀀𝔻ƀ;DE͈͉͍䂨ot;惜qual;扐blèCDLRUVͣͲ΂ϏϢϸontourIntegraìȹoɴ͹\0\0ͻ»͉nArrow;懓Āeo·ΤftƀARTΐΖΡrrow;懐ightArrow;懔eåˊngĀLRΫτeftĀARγιrrow;柸ightArrow;柺ightArrow;柹ightĀATϘϞrrow;懒ee;抨pɁϩ\0\0ϯrrow;懑ownArrow;懕erticalBar;戥ǹABLRTaВЪаўѿͼrrowƀ;BUНОТ憓ar;椓pArrow;懵reve;䌑eft˒к\0ц\0ѐightVector;楐eeVector;楞ectorĀ;Bљњ憽ar;楖ightǔѧ\0ѱeeVector;楟ectorĀ;BѺѻ懁ar;楗eeĀ;A҆҇护rrow;憧ĀctҒҗr;쀀𝒟rok;䄐ࠀNTacdfglmopqstuxҽӀӄӋӞӢӧӮӵԡԯԶՒ՝ՠեG;䅊H耻Ð䃐cute耻É䃉ƀaiyӒӗӜron;䄚rc耻Ê䃊;䐭ot;䄖r;쀀𝔈rave耻È䃈ement;戈ĀapӺӾcr;䄒tyɓԆ\0\0ԒmallSquare;旻erySmallSquare;斫ĀgpԦԪon;䄘f;쀀𝔼silon;䎕uĀaiԼՉlĀ;TՂՃ橵ilde;扂librium;懌Āci՗՚r;愰m;橳a;䎗ml耻Ë䃋Āipժկsts;戃onentialE;慇ʀcfiosօֈ֍ֲ׌y;䐤r;쀀𝔉lledɓ֗\0\0֣mallSquare;旼erySmallSquare;斪Ͱֺ\0ֿ\0\0ׄf;쀀𝔽All;戀riertrf;愱cò׋؀JTabcdfgorstר׬ׯ׺؀ؒؖ؛؝أ٬ٲcy;䐃耻>䀾mmaĀ;d׷׸䎓;䏜reve;䄞ƀeiy؇،ؐdil;䄢rc;䄜;䐓ot;䄠r;쀀𝔊;拙pf;쀀𝔾eater̀EFGLSTصلَٖٛ٦qualĀ;Lؾؿ扥ess;招ullEqual;执reater;檢ess;扷lantEqual;橾ilde;扳cr;쀀𝒢;扫ЀAacfiosuڅڋږڛڞڪھۊRDcy;䐪Āctڐڔek;䋇;䁞irc;䄤r;愌lbertSpace;愋ǰگ\0ڲf;愍izontalLine;攀Āctۃۅòکrok;䄦mpńېۘownHumðįqual;扏܀EJOacdfgmnostuۺ۾܃܇܎ܚܞܡܨ݄ݸދޏޕcy;䐕lig;䄲cy;䐁cute耻Í䃍Āiyܓܘrc耻Î䃎;䐘ot;䄰r;愑rave耻Ì䃌ƀ;apܠܯܿĀcgܴܷr;䄪inaryI;慈lieóϝǴ݉\0ݢĀ;eݍݎ戬Āgrݓݘral;戫section;拂isibleĀCTݬݲomma;恣imes;恢ƀgptݿރވon;䄮f;쀀𝕀a;䎙cr;愐ilde;䄨ǫޚ\0ޞcy;䐆l耻Ï䃏ʀcfosuެ޷޼߂ߐĀiyޱ޵rc;䄴;䐙r;쀀𝔍pf;쀀𝕁ǣ߇\0ߌr;쀀𝒥rcy;䐈kcy;䐄΀HJacfosߤߨ߽߬߱ࠂࠈcy;䐥cy;䐌ppa;䎚Āey߶߻dil;䄶;䐚r;쀀𝔎pf;쀀𝕂cr;쀀𝒦րJTaceflmostࠥࠩࠬࡐࡣ঳সে্਷ੇcy;䐉耻<䀼ʀcmnpr࠷࠼ࡁࡄࡍute;䄹bda;䎛g;柪lacetrf;愒r;憞ƀaeyࡗ࡜ࡡron;䄽dil;䄻;䐛Āfsࡨ॰tԀACDFRTUVarࡾࢩࢱࣦ࣠ࣼयज़ΐ४Ānrࢃ࢏gleBracket;柨rowƀ;BR࢙࢚࢞憐ar;懤ightArrow;懆eiling;挈oǵࢷ\0ࣃbleBracket;柦nǔࣈ\0࣒eeVector;楡ectorĀ;Bࣛࣜ懃ar;楙loor;挊ightĀAV࣯ࣵrrow;憔ector;楎Āerँगeƀ;AVउऊऐ抣rrow;憤ector;楚iangleƀ;BEतथऩ抲ar;槏qual;抴pƀDTVषूौownVector;楑eeVector;楠ectorĀ;Bॖॗ憿ar;楘ectorĀ;B॥०憼ar;楒ightáΜs̀EFGLSTॾঋকঝঢভqualGreater;拚ullEqual;扦reater;扶ess;檡lantEqual;橽ilde;扲r;쀀𝔏Ā;eঽা拘ftarrow;懚idot;䄿ƀnpw৔ਖਛgȀLRlr৞৷ਂਐeftĀAR০৬rrow;柵ightArrow;柷ightArrow;柶eftĀarγਊightáοightáϊf;쀀𝕃erĀLRਢਬeftArrow;憙ightArrow;憘ƀchtਾੀੂòࡌ;憰rok;䅁;扪Ѐacefiosuਗ਼੝੠੷੼અઋ઎p;椅y;䐜Ādl੥੯iumSpace;恟lintrf;愳r;쀀𝔐nusPlus;戓pf;쀀𝕄cò੶;䎜ҀJacefostuણધભીଔଙඑ඗ඞcy;䐊cute;䅃ƀaey઴હાron;䅇dil;䅅;䐝ƀgswે૰଎ativeƀMTV૓૟૨ediumSpace;怋hiĀcn૦૘ë૙eryThiî૙tedĀGL૸ଆreaterGreateòٳessLesóੈLine;䀊r;쀀𝔑ȀBnptଢନଷ଺reak;恠BreakingSpace;䂠f;愕ڀ;CDEGHLNPRSTV୕ୖ୪୼஡௫ఄ౞಄ದ೘ൡඅ櫬Āou୛୤ngruent;扢pCap;扭oubleVerticalBar;戦ƀlqxஃஊ஛ement;戉ualĀ;Tஒஓ扠ilde;쀀≂̸ists;戄reater΀;EFGLSTஶஷ஽௉௓௘௥扯qual;扱ullEqual;쀀≧̸reater;쀀≫̸ess;批lantEqual;쀀⩾̸ilde;扵umpń௲௽ownHump;쀀≎̸qual;쀀≏̸eĀfsఊధtTriangleƀ;BEచఛడ拪ar;쀀⧏̸qual;括s̀;EGLSTవశ఼ౄోౘ扮qual;扰reater;扸ess;쀀≪̸lantEqual;쀀⩽̸ilde;扴estedĀGL౨౹reaterGreater;쀀⪢̸essLess;쀀⪡̸recedesƀ;ESಒಓಛ技qual;쀀⪯̸lantEqual;拠ĀeiಫಹverseElement;戌ghtTriangleƀ;BEೋೌ೒拫ar;쀀⧐̸qual;拭ĀquೝഌuareSuĀbp೨೹setĀ;E೰ೳ쀀⊏̸qual;拢ersetĀ;Eഃആ쀀⊐̸qual;拣ƀbcpഓതൎsetĀ;Eഛഞ쀀⊂⃒qual;抈ceedsȀ;ESTലള഻െ抁qual;쀀⪰̸lantEqual;拡ilde;쀀≿̸ersetĀ;E൘൛쀀⊃⃒qual;抉ildeȀ;EFT൮൯൵ൿ扁qual;扄ullEqual;扇ilde;扉erticalBar;戤cr;쀀𝒩ilde耻Ñ䃑;䎝܀Eacdfgmoprstuvලෂ෉෕ෛ෠෧෼ขภยา฿ไlig;䅒cute耻Ó䃓Āiy෎ීrc耻Ô䃔;䐞blac;䅐r;쀀𝔒rave耻Ò䃒ƀaei෮ෲ෶cr;䅌ga;䎩cron;䎟pf;쀀𝕆enCurlyĀDQฎบoubleQuote;怜uote;怘;橔Āclวฬr;쀀𝒪ash耻Ø䃘iŬื฼de耻Õ䃕es;樷ml耻Ö䃖erĀBP๋๠Āar๐๓r;怾acĀek๚๜;揞et;掴arenthesis;揜Ҁacfhilors๿ງຊຏຒດຝະ໼rtialD;戂y;䐟r;쀀𝔓i;䎦;䎠usMinus;䂱Āipຢອncareplanåڝf;愙Ȁ;eio຺ູ໠໤檻cedesȀ;EST່້໏໚扺qual;檯lantEqual;扼ilde;找me;怳Ādp໩໮uct;戏ortionĀ;aȥ໹l;戝Āci༁༆r;쀀𝒫;䎨ȀUfos༑༖༛༟OT耻"䀢r;쀀𝔔pf;愚cr;쀀𝒬؀BEacefhiorsu༾གྷཇའཱིྦྷྪྭ႖ႩႴႾarr;椐G耻®䂮ƀcnrཎནབute;䅔g;柫rĀ;tཛྷཝ憠l;椖ƀaeyཧཬཱron;䅘dil;䅖;䐠Ā;vླྀཹ愜erseĀEUྂྙĀlq྇ྎement;戋uilibrium;懋pEquilibrium;楯r»ཹo;䎡ghtЀACDFTUVa࿁࿫࿳ဢဨၛႇϘĀnr࿆࿒gleBracket;柩rowƀ;BL࿜࿝࿡憒ar;懥eftArrow;懄eiling;按oǵ࿹\0စbleBracket;柧nǔည\0နeeVector;楝ectorĀ;Bဝသ懂ar;楕loor;挋Āerိ၃eƀ;AVဵံြ抢rrow;憦ector;楛iangleƀ;BEၐၑၕ抳ar;槐qual;抵pƀDTVၣၮၸownVector;楏eeVector;楜ectorĀ;Bႂႃ憾ar;楔ectorĀ;B႑႒懀ar;楓Āpuႛ႞f;愝ndImplies;楰ightarrow;懛ĀchႹႼr;愛;憱leDelayed;槴ڀHOacfhimoqstuფჱჷჽᄙᄞᅑᅖᅡᅧᆵᆻᆿĀCcჩხHcy;䐩y;䐨FTcy;䐬cute;䅚ʀ;aeiyᄈᄉᄎᄓᄗ檼ron;䅠dil;䅞rc;䅜;䐡r;쀀𝔖ortȀDLRUᄪᄴᄾᅉownArrow»ОeftArrow»࢚ightArrow»࿝pArrow;憑gma;䎣allCircle;战pf;쀀𝕊ɲᅭ\0\0ᅰt;戚areȀ;ISUᅻᅼᆉᆯ斡ntersection;抓uĀbpᆏᆞsetĀ;Eᆗᆘ抏qual;抑ersetĀ;Eᆨᆩ抐qual;抒nion;抔cr;쀀𝒮ar;拆ȀbcmpᇈᇛሉላĀ;sᇍᇎ拐etĀ;Eᇍᇕqual;抆ĀchᇠህeedsȀ;ESTᇭᇮᇴᇿ扻qual;檰lantEqual;扽ilde;承Tháྌ;我ƀ;esሒሓሣ拑rsetĀ;Eሜም抃qual;抇et»ሓրHRSacfhiorsሾቄ቉ቕ቞ቱቶኟዂወዑORN耻Þ䃞ADE;愢ĀHc቎ቒcy;䐋y;䐦Ābuቚቜ;䀉;䎤ƀaeyብቪቯron;䅤dil;䅢;䐢r;쀀𝔗Āeiቻ኉ǲኀ\0ኇefore;戴a;䎘Ācn኎ኘkSpace;쀀  Space;怉ldeȀ;EFTካኬኲኼ戼qual;扃ullEqual;扅ilde;扈pf;쀀𝕋ipleDot;惛Āctዖዛr;쀀𝒯rok;䅦ૡዷጎጚጦ\0ጬጱ\0\0\0\0\0ጸጽ፷ᎅ\0᏿ᐄᐊᐐĀcrዻጁute耻Ú䃚rĀ;oጇገ憟cir;楉rǣጓ\0጖y;䐎ve;䅬Āiyጞጣrc耻Û䃛;䐣blac;䅰r;쀀𝔘rave耻Ù䃙acr;䅪Ādiፁ፩erĀBPፈ፝Āarፍፐr;䁟acĀekፗፙ;揟et;掵arenthesis;揝onĀ;P፰፱拃lus;抎Āgp፻፿on;䅲f;쀀𝕌ЀADETadps᎕ᎮᎸᏄϨᏒᏗᏳrrowƀ;BDᅐᎠᎤar;椒ownArrow;懅ownArrow;憕quilibrium;楮eeĀ;AᏋᏌ报rrow;憥ownáϳerĀLRᏞᏨeftArrow;憖ightArrow;憗iĀ;lᏹᏺ䏒on;䎥ing;䅮cr;쀀𝒰ilde;䅨ml耻Ü䃜ҀDbcdefosvᐧᐬᐰᐳᐾᒅᒊᒐᒖash;披ar;櫫y;䐒ashĀ;lᐻᐼ抩;櫦Āerᑃᑅ;拁ƀbtyᑌᑐᑺar;怖Ā;iᑏᑕcalȀBLSTᑡᑥᑪᑴar;戣ine;䁼eparator;杘ilde;所ThinSpace;怊r;쀀𝔙pf;쀀𝕍cr;쀀𝒱dash;抪ʀcefosᒧᒬᒱᒶᒼirc;䅴dge;拀r;쀀𝔚pf;쀀𝕎cr;쀀𝒲Ȁfiosᓋᓐᓒᓘr;쀀𝔛;䎞pf;쀀𝕏cr;쀀𝒳ҀAIUacfosuᓱᓵᓹᓽᔄᔏᔔᔚᔠcy;䐯cy;䐇cy;䐮cute耻Ý䃝Āiyᔉᔍrc;䅶;䐫r;쀀𝔜pf;쀀𝕐cr;쀀𝒴ml;䅸ЀHacdefosᔵᔹᔿᕋᕏᕝᕠᕤcy;䐖cute;䅹Āayᕄᕉron;䅽;䐗ot;䅻ǲᕔ\0ᕛoWidtè૙a;䎖r;愨pf;愤cr;쀀𝒵௡ᖃᖊᖐ\0ᖰᖶᖿ\0\0\0\0ᗆᗛᗫᙟ᙭\0ᚕ᚛ᚲᚹ\0ᚾcute耻á䃡reve;䄃̀;Ediuyᖜᖝᖡᖣᖨᖭ戾;쀀∾̳;房rc耻â䃢te肻´̆;䐰lig耻æ䃦Ā;r²ᖺ;쀀𝔞rave耻à䃠ĀepᗊᗖĀfpᗏᗔsym;愵èᗓha;䎱ĀapᗟcĀclᗤᗧr;䄁g;樿ɤᗰ\0\0ᘊʀ;adsvᗺᗻᗿᘁᘇ戧nd;橕;橜lope;橘;橚΀;elmrszᘘᘙᘛᘞᘿᙏᙙ戠;榤e»ᘙsdĀ;aᘥᘦ戡ѡᘰᘲᘴᘶᘸᘺᘼᘾ;榨;榩;榪;榫;榬;榭;榮;榯tĀ;vᙅᙆ戟bĀ;dᙌᙍ抾;榝Āptᙔᙗh;戢»¹arr;捼Āgpᙣᙧon;䄅f;쀀𝕒΀;Eaeiop዁ᙻᙽᚂᚄᚇᚊ;橰cir;橯;扊d;手s;䀧roxĀ;e዁ᚒñᚃing耻å䃥ƀctyᚡᚦᚨr;쀀𝒶;䀪mpĀ;e዁ᚯñʈilde耻ã䃣ml耻ä䃤Āciᛂᛈoninôɲnt;樑ࠀNabcdefiklnoprsu᛭ᛱᜰ᜼ᝃᝈ᝸᝽០៦ᠹᡐᜍ᤽᥈ᥰot;櫭Ācrᛶ᜞kȀcepsᜀᜅᜍᜓong;扌psilon;䏶rime;怵imĀ;e᜚᜛戽q;拍Ŷᜢᜦee;抽edĀ;gᜬᜭ挅e»ᜭrkĀ;t፜᜷brk;掶Āoyᜁᝁ;䐱quo;怞ʀcmprtᝓ᝛ᝡᝤᝨausĀ;eĊĉptyv;榰séᜌnoõēƀahwᝯ᝱ᝳ;䎲;愶een;扬r;쀀𝔟g΀costuvwឍឝឳេ៕៛៞ƀaiuបពរðݠrc;旯p»፱ƀdptឤឨឭot;樀lus;樁imes;樂ɱឹ\0\0ើcup;樆ar;昅riangleĀdu៍្own;施p;斳plus;樄eåᑄåᒭarow;植ƀako៭ᠦᠵĀcn៲ᠣkƀlst៺֫᠂ozenge;槫riangleȀ;dlr᠒᠓᠘᠝斴own;斾eft;旂ight;斸k;搣Ʊᠫ\0ᠳƲᠯ\0ᠱ;斒;斑4;斓ck;斈ĀeoᠾᡍĀ;qᡃᡆ쀀=⃥uiv;쀀≡⃥t;挐Ȁptwxᡙᡞᡧᡬf;쀀𝕓Ā;tᏋᡣom»Ꮜtie;拈؀DHUVbdhmptuvᢅᢖᢪᢻᣗᣛᣬ᣿ᤅᤊᤐᤡȀLRlrᢎᢐᢒᢔ;敗;敔;敖;敓ʀ;DUduᢡᢢᢤᢦᢨ敐;敦;敩;敤;敧ȀLRlrᢳᢵᢷᢹ;敝;敚;敜;教΀;HLRhlrᣊᣋᣍᣏᣑᣓᣕ救;敬;散;敠;敫;敢;敟ox;槉ȀLRlrᣤᣦᣨᣪ;敕;敒;攐;攌ʀ;DUduڽ᣷᣹᣻᣽;敥;敨;攬;攴inus;抟lus;択imes;抠ȀLRlrᤙᤛᤝ᤟;敛;敘;攘;攔΀;HLRhlrᤰᤱᤳᤵᤷ᤻᤹攂;敪;敡;敞;攼;攤;攜Āevģ᥂bar耻¦䂦Ȁceioᥑᥖᥚᥠr;쀀𝒷mi;恏mĀ;e᜚᜜lƀ;bhᥨᥩᥫ䁜;槅sub;柈Ŭᥴ᥾lĀ;e᥹᥺怢t»᥺pƀ;Eeįᦅᦇ;檮Ā;qۜۛೡᦧ\0᧨ᨑᨕᨲ\0ᨷᩐ\0\0᪴\0\0᫁\0\0ᬡᬮ᭍᭒\0᯽\0ᰌƀcpr᦭ᦲ᧝ute;䄇̀;abcdsᦿᧀᧄ᧊᧕᧙戩nd;橄rcup;橉Āau᧏᧒p;橋p;橇ot;橀;쀀∩︀Āeo᧢᧥t;恁îړȀaeiu᧰᧻ᨁᨅǰ᧵\0᧸s;橍on;䄍dil耻ç䃧rc;䄉psĀ;sᨌᨍ橌m;橐ot;䄋ƀdmnᨛᨠᨦil肻¸ƭptyv;榲t脀¢;eᨭᨮ䂢räƲr;쀀𝔠ƀceiᨽᩀᩍy;䑇ckĀ;mᩇᩈ朓ark»ᩈ;䏇r΀;Ecefms᩟᩠ᩢᩫ᪤᪪᪮旋;槃ƀ;elᩩᩪᩭ䋆q;扗eɡᩴ\0\0᪈rrowĀlr᩼᪁eft;憺ight;憻ʀRSacd᪒᪔᪖᪚᪟»ཇ;擈st;抛irc;抚ash;抝nint;樐id;櫯cir;槂ubsĀ;u᪻᪼晣it»᪼ˬ᫇᫔᫺\0ᬊonĀ;eᫍᫎ䀺Ā;qÇÆɭ᫙\0\0᫢aĀ;t᫞᫟䀬;䁀ƀ;fl᫨᫩᫫戁îᅠeĀmx᫱᫶ent»᫩eóɍǧ᫾\0ᬇĀ;dኻᬂot;橭nôɆƀfryᬐᬔᬗ;쀀𝕔oäɔ脀©;sŕᬝr;愗Āaoᬥᬩrr;憵ss;朗Ācuᬲᬷr;쀀𝒸Ābpᬼ᭄Ā;eᭁᭂ櫏;櫑Ā;eᭉᭊ櫐;櫒dot;拯΀delprvw᭠᭬᭷ᮂᮬᯔ᯹arrĀlr᭨᭪;椸;椵ɰ᭲\0\0᭵r;拞c;拟arrĀ;p᭿ᮀ憶;椽̀;bcdosᮏᮐᮖᮡᮥᮨ截rcap;橈Āauᮛᮞp;橆p;橊ot;抍r;橅;쀀∪︀Ȁalrv᮵ᮿᯞᯣrrĀ;mᮼᮽ憷;椼yƀevwᯇᯔᯘqɰᯎ\0\0ᯒreã᭳uã᭵ee;拎edge;拏en耻¤䂤earrowĀlrᯮ᯳eft»ᮀight»ᮽeäᯝĀciᰁᰇoninôǷnt;戱lcty;挭ঀAHabcdefhijlorstuwz᰸᰻᰿ᱝᱩᱵᲊᲞᲬᲷ᳻᳿ᴍᵻᶑᶫᶻ᷆᷍rò΁ar;楥Ȁglrs᱈ᱍ᱒᱔ger;怠eth;愸òᄳhĀ;vᱚᱛ怐»ऊūᱡᱧarow;椏aã̕Āayᱮᱳron;䄏;䐴ƀ;ao̲ᱼᲄĀgrʿᲁr;懊tseq;橷ƀglmᲑᲔᲘ耻°䂰ta;䎴ptyv;榱ĀirᲣᲨsht;楿;쀀𝔡arĀlrᲳᲵ»ࣜ»သʀaegsv᳂͸᳖᳜᳠mƀ;oș᳊᳔ndĀ;ș᳑uit;晦amma;䏝in;拲ƀ;io᳧᳨᳸䃷de脀÷;o᳧ᳰntimes;拇nø᳷cy;䑒cɯᴆ\0\0ᴊrn;挞op;挍ʀlptuwᴘᴝᴢᵉᵕlar;䀤f;쀀𝕕ʀ;emps̋ᴭᴷᴽᵂqĀ;d͒ᴳot;扑inus;戸lus;戔quare;抡blebarwedgåúnƀadhᄮᵝᵧownarrowóᲃarpoonĀlrᵲᵶefôᲴighôᲶŢᵿᶅkaro÷གɯᶊ\0\0ᶎrn;挟op;挌ƀcotᶘᶣᶦĀryᶝᶡ;쀀𝒹;䑕l;槶rok;䄑Ādrᶰᶴot;拱iĀ;fᶺ᠖斿Āah᷀᷃ròЩaòྦangle;榦Āci᷒ᷕy;䑟grarr;柿ऀDacdefglmnopqrstuxḁḉḙḸոḼṉṡṾấắẽỡἪἷὄ὎὚ĀDoḆᴴoôᲉĀcsḎḔute耻é䃩ter;橮ȀaioyḢḧḱḶron;䄛rĀ;cḭḮ扖耻ê䃪lon;払;䑍ot;䄗ĀDrṁṅot;扒;쀀𝔢ƀ;rsṐṑṗ檚ave耻è䃨Ā;dṜṝ檖ot;檘Ȁ;ilsṪṫṲṴ檙nters;揧;愓Ā;dṹṺ檕ot;檗ƀapsẅẉẗcr;䄓tyƀ;svẒẓẕ戅et»ẓpĀ1;ẝẤĳạả;怄;怅怃ĀgsẪẬ;䅋p;怂ĀgpẴẸon;䄙f;쀀𝕖ƀalsỄỎỒrĀ;sỊị拕l;槣us;橱iƀ;lvỚớở䎵on»ớ;䏵ȀcsuvỪỳἋἣĀioữḱrc»Ḯɩỹ\0\0ỻíՈantĀglἂἆtr»ṝess»Ṻƀaeiἒ἖Ἒls;䀽st;扟vĀ;DȵἠD;橸parsl;槥ĀDaἯἳot;打rr;楱ƀcdiἾὁỸr;愯oô͒ĀahὉὋ;䎷耻ð䃰Āmrὓὗl耻ë䃫o;悬ƀcipὡὤὧl;䀡sôծĀeoὬὴctatioîՙnentialåչৡᾒ\0ᾞ\0ᾡᾧ\0\0ῆῌ\0ΐ\0ῦῪ \0 ⁚llingdotseñṄy;䑄male;晀ƀilrᾭᾳ῁lig;耀ﬃɩᾹ\0\0᾽g;耀ﬀig;耀ﬄ;쀀𝔣lig;耀ﬁlig;쀀fjƀaltῙ῜ῡt;晭ig;耀ﬂns;斱of;䆒ǰ΅\0ῳf;쀀𝕗ĀakֿῷĀ;vῼ´拔;櫙artint;樍Āao‌⁕Ācs‑⁒α‚‰‸⁅⁈\0⁐β•‥‧‪‬\0‮耻½䂽;慓耻¼䂼;慕;慙;慛Ƴ‴\0‶;慔;慖ʴ‾⁁\0\0⁃耻¾䂾;慗;慜5;慘ƶ⁌\0⁎;慚;慝8;慞l;恄wn;挢cr;쀀𝒻ࢀEabcdefgijlnorstv₂₉₟₥₰₴⃰⃵⃺⃿℃ℒℸ̗ℾ⅒↞Ā;lٍ₇;檌ƀcmpₐₕ₝ute;䇵maĀ;dₜ᳚䎳;檆reve;䄟Āiy₪₮rc;䄝;䐳ot;䄡Ȁ;lqsؾق₽⃉ƀ;qsؾٌ⃄lanô٥Ȁ;cdl٥⃒⃥⃕c;檩otĀ;o⃜⃝檀Ā;l⃢⃣檂;檄Ā;e⃪⃭쀀⋛︀s;檔r;쀀𝔤Ā;gٳ؛mel;愷cy;䑓Ȁ;Eajٚℌℎℐ;檒;檥;檤ȀEaesℛℝ℩ℴ;扩pĀ;p℣ℤ檊rox»ℤĀ;q℮ℯ檈Ā;q℮ℛim;拧pf;쀀𝕘Āci⅃ⅆr;愊mƀ;el٫ⅎ⅐;檎;檐茀>;cdlqr׮ⅠⅪⅮⅳⅹĀciⅥⅧ;檧r;橺ot;拗Par;榕uest;橼ʀadelsↄⅪ←ٖ↛ǰ↉\0↎proø₞r;楸qĀlqؿ↖lesó₈ií٫Āen↣↭rtneqq;쀀≩︀Å↪ԀAabcefkosy⇄⇇⇱⇵⇺∘∝∯≨≽ròΠȀilmr⇐⇔⇗⇛rsðᒄf»․ilôکĀdr⇠⇤cy;䑊ƀ;cwࣴ⇫⇯ir;楈;憭ar;意irc;䄥ƀalr∁∎∓rtsĀ;u∉∊晥it»∊lip;怦con;抹r;쀀𝔥sĀew∣∩arow;椥arow;椦ʀamopr∺∾≃≞≣rr;懿tht;戻kĀlr≉≓eftarrow;憩ightarrow;憪f;쀀𝕙bar;怕ƀclt≯≴≸r;쀀𝒽asè⇴rok;䄧Ābp⊂⊇ull;恃hen»ᱛૡ⊣\0⊪\0⊸⋅⋎\0⋕⋳\0\0⋸⌢⍧⍢⍿\0⎆⎪⎴cute耻í䃭ƀ;iyݱ⊰⊵rc耻î䃮;䐸Ācx⊼⊿y;䐵cl耻¡䂡ĀfrΟ⋉;쀀𝔦rave耻ì䃬Ȁ;inoܾ⋝⋩⋮Āin⋢⋦nt;樌t;戭fin;槜ta;愩lig;䄳ƀaop⋾⌚⌝ƀcgt⌅⌈⌗r;䄫ƀelpܟ⌏⌓inåގarôܠh;䄱f;抷ed;䆵ʀ;cfotӴ⌬⌱⌽⍁are;愅inĀ;t⌸⌹戞ie;槝doô⌙ʀ;celpݗ⍌⍐⍛⍡al;抺Āgr⍕⍙eróᕣã⍍arhk;樗rod;樼Ȁcgpt⍯⍲⍶⍻y;䑑on;䄯f;쀀𝕚a;䎹uest耻¿䂿Āci⎊⎏r;쀀𝒾nʀ;EdsvӴ⎛⎝⎡ӳ;拹ot;拵Ā;v⎦⎧拴;拳Ā;iݷ⎮lde;䄩ǫ⎸\0⎼cy;䑖l耻ï䃯̀cfmosu⏌⏗⏜⏡⏧⏵Āiy⏑⏕rc;䄵;䐹r;쀀𝔧ath;䈷pf;쀀𝕛ǣ⏬\0⏱r;쀀𝒿rcy;䑘kcy;䑔Ѐacfghjos␋␖␢␧␭␱␵␻ppaĀ;v␓␔䎺;䏰Āey␛␠dil;䄷;䐺r;쀀𝔨reen;䄸cy;䑅cy;䑜pf;쀀𝕜cr;쀀𝓀஀ABEHabcdefghjlmnoprstuv⑰⒁⒆⒍⒑┎┽╚▀♎♞♥♹♽⚚⚲⛘❝❨➋⟀⠁⠒ƀart⑷⑺⑼rò৆òΕail;椛arr;椎Ā;gঔ⒋;檋ar;楢ॣ⒥\0⒪\0⒱\0\0\0\0\0⒵Ⓔ\0ⓆⓈⓍ\0⓹ute;䄺mptyv;榴raîࡌbda;䎻gƀ;dlࢎⓁⓃ;榑åࢎ;檅uo耻«䂫rЀ;bfhlpst࢙ⓞⓦⓩ⓫⓮⓱⓵Ā;f࢝ⓣs;椟s;椝ë≒p;憫l;椹im;楳l;憢ƀ;ae⓿─┄檫il;椙Ā;s┉┊檭;쀀⪭︀ƀabr┕┙┝rr;椌rk;杲Āak┢┬cĀek┨┪;䁻;䁛Āes┱┳;榋lĀdu┹┻;榏;榍Ȁaeuy╆╋╖╘ron;䄾Ādi═╔il;䄼ìࢰâ┩;䐻Ȁcqrs╣╦╭╽a;椶uoĀ;rนᝆĀdu╲╷har;楧shar;楋h;憲ʀ;fgqs▋▌উ◳◿扤tʀahlrt▘▤▷◂◨rrowĀ;t࢙□aé⓶arpoonĀdu▯▴own»њp»०eftarrows;懇ightƀahs◍◖◞rrowĀ;sࣴࢧarpoonó྘quigarro÷⇰hreetimes;拋ƀ;qs▋ও◺lanôবʀ;cdgsব☊☍☝☨c;檨otĀ;o☔☕橿Ā;r☚☛檁;檃Ā;e☢☥쀀⋚︀s;檓ʀadegs☳☹☽♉♋pproøⓆot;拖qĀgq♃♅ôউgtò⒌ôছiíলƀilr♕࣡♚sht;楼;쀀𝔩Ā;Eজ♣;檑š♩♶rĀdu▲♮Ā;l॥♳;楪lk;斄cy;䑙ʀ;achtੈ⚈⚋⚑⚖rò◁orneòᴈard;楫ri;旺Āio⚟⚤dot;䅀ustĀ;a⚬⚭掰che»⚭ȀEaes⚻⚽⛉⛔;扨pĀ;p⛃⛄檉rox»⛄Ā;q⛎⛏檇Ā;q⛎⚻im;拦Ѐabnoptwz⛩⛴⛷✚✯❁❇❐Ānr⛮⛱g;柬r;懽rëࣁgƀlmr⛿✍✔eftĀar০✇ightá৲apsto;柼ightá৽parrowĀlr✥✩efô⓭ight;憬ƀafl✶✹✽r;榅;쀀𝕝us;樭imes;樴š❋❏st;戗áፎƀ;ef❗❘᠀旊nge»❘arĀ;l❤❥䀨t;榓ʀachmt❳❶❼➅➇ròࢨorneòᶌarĀ;d྘➃;業;怎ri;抿̀achiqt➘➝ੀ➢➮➻quo;怹r;쀀𝓁mƀ;egল➪➬;檍;檏Ābu┪➳oĀ;rฟ➹;怚rok;䅂萀<;cdhilqrࠫ⟒☹⟜⟠⟥⟪⟰Āci⟗⟙;檦r;橹reå◲mes;拉arr;楶uest;橻ĀPi⟵⟹ar;榖ƀ;ef⠀भ᠛旃rĀdu⠇⠍shar;楊har;楦Āen⠗⠡rtneqq;쀀≨︀Å⠞܀Dacdefhilnopsu⡀⡅⢂⢎⢓⢠⢥⢨⣚⣢⣤ઃ⣳⤂Dot;戺Ȁclpr⡎⡒⡣⡽r耻¯䂯Āet⡗⡙;時Ā;e⡞⡟朠se»⡟Ā;sျ⡨toȀ;dluျ⡳⡷⡻owîҌefôएðᏑker;斮Āoy⢇⢌mma;権;䐼ash;怔asuredangle»ᘦr;쀀𝔪o;愧ƀcdn⢯⢴⣉ro耻µ䂵Ȁ;acdᑤ⢽⣀⣄sôᚧir;櫰ot肻·Ƶusƀ;bd⣒ᤃ⣓戒Ā;uᴼ⣘;横ţ⣞⣡p;櫛ò−ðઁĀdp⣩⣮els;抧f;쀀𝕞Āct⣸⣽r;쀀𝓂pos»ᖝƀ;lm⤉⤊⤍䎼timap;抸ఀGLRVabcdefghijlmoprstuvw⥂⥓⥾⦉⦘⧚⧩⨕⨚⩘⩝⪃⪕⪤⪨⬄⬇⭄⭿⮮ⰴⱧⱼ⳩Āgt⥇⥋;쀀⋙̸Ā;v⥐௏쀀≫⃒ƀelt⥚⥲⥶ftĀar⥡⥧rrow;懍ightarrow;懎;쀀⋘̸Ā;v⥻ే쀀≪⃒ightarrow;懏ĀDd⦎⦓ash;抯ash;抮ʀbcnpt⦣⦧⦬⦱⧌la»˞ute;䅄g;쀀∠⃒ʀ;Eiop඄⦼⧀⧅⧈;쀀⩰̸d;쀀≋̸s;䅉roø඄urĀ;a⧓⧔普lĀ;s⧓ସǳ⧟\0⧣p肻\xA0ଷmpĀ;e௹ఀʀaeouy⧴⧾⨃⨐⨓ǰ⧹\0⧻;橃on;䅈dil;䅆ngĀ;dൾ⨊ot;쀀⩭̸p;橂;䐽ash;怓΀;Aadqsxஒ⨩⨭⨻⩁⩅⩐rr;懗rĀhr⨳⨶k;椤Ā;oᏲᏰot;쀀≐̸uiöୣĀei⩊⩎ar;椨í஘istĀ;s஠டr;쀀𝔫ȀEest௅⩦⩹⩼ƀ;qs஼⩭௡ƀ;qs஼௅⩴lanô௢ií௪Ā;rஶ⪁»ஷƀAap⪊⪍⪑rò⥱rr;憮ar;櫲ƀ;svྍ⪜ྌĀ;d⪡⪢拼;拺cy;䑚΀AEadest⪷⪺⪾⫂⫅⫶⫹rò⥦;쀀≦̸rr;憚r;急Ȁ;fqs఻⫎⫣⫯tĀar⫔⫙rro÷⫁ightarro÷⪐ƀ;qs఻⪺⫪lanôౕĀ;sౕ⫴»శiíౝĀ;rవ⫾iĀ;eచథiäඐĀpt⬌⬑f;쀀𝕟膀¬;in⬙⬚⬶䂬nȀ;Edvஉ⬤⬨⬮;쀀⋹̸ot;쀀⋵̸ǡஉ⬳⬵;拷;拶iĀ;vಸ⬼ǡಸ⭁⭃;拾;拽ƀaor⭋⭣⭩rȀ;ast୻⭕⭚⭟lleì୻l;쀀⫽⃥;쀀∂̸lint;樔ƀ;ceಒ⭰⭳uåಥĀ;cಘ⭸Ā;eಒ⭽ñಘȀAait⮈⮋⮝⮧rò⦈rrƀ;cw⮔⮕⮙憛;쀀⤳̸;쀀↝̸ghtarrow»⮕riĀ;eೋೖ΀chimpqu⮽⯍⯙⬄୸⯤⯯Ȁ;cerല⯆ഷ⯉uå൅;쀀𝓃ortɭ⬅\0\0⯖ará⭖mĀ;e൮⯟Ā;q൴൳suĀbp⯫⯭å೸åഋƀbcp⯶ⰑⰙȀ;Ees⯿ⰀഢⰄ抄;쀀⫅̸etĀ;eഛⰋqĀ;qണⰀcĀ;eലⰗñസȀ;EesⰢⰣൟⰧ抅;쀀⫆̸etĀ;e൘ⰮqĀ;qൠⰣȀgilrⰽⰿⱅⱇìௗlde耻ñ䃱çృiangleĀlrⱒⱜeftĀ;eచⱚñదightĀ;eೋⱥñ೗Ā;mⱬⱭ䎽ƀ;esⱴⱵⱹ䀣ro;愖p;怇ҀDHadgilrsⲏⲔⲙⲞⲣⲰⲶⳓⳣash;抭arr;椄p;쀀≍⃒ash;抬ĀetⲨⲬ;쀀≥⃒;쀀>⃒nfin;槞ƀAetⲽⳁⳅrr;椂;쀀≤⃒Ā;rⳊⳍ쀀<⃒ie;쀀⊴⃒ĀAtⳘⳜrr;椃rie;쀀⊵⃒im;쀀∼⃒ƀAan⳰⳴ⴂrr;懖rĀhr⳺⳽k;椣Ā;oᏧᏥear;椧ቓ᪕\0\0\0\0\0\0\0\0\0\0\0\0\0ⴭ\0ⴸⵈⵠⵥ⵲ⶄᬇ\0\0ⶍⶫ\0ⷈⷎ\0ⷜ⸙⸫⸾⹃Ācsⴱ᪗ute耻ó䃳ĀiyⴼⵅrĀ;c᪞ⵂ耻ô䃴;䐾ʀabios᪠ⵒⵗǈⵚlac;䅑v;樸old;榼lig;䅓Ācr⵩⵭ir;榿;쀀𝔬ͯ⵹\0\0⵼\0ⶂn;䋛ave耻ò䃲;槁Ābmⶈ෴ar;榵Ȁacitⶕ⶘ⶥⶨrò᪀Āir⶝ⶠr;榾oss;榻nå๒;槀ƀaeiⶱⶵⶹcr;䅍ga;䏉ƀcdnⷀⷅǍron;䎿;榶pf;쀀𝕠ƀaelⷔ⷗ǒr;榷rp;榹΀;adiosvⷪⷫⷮ⸈⸍⸐⸖戨rò᪆Ȁ;efmⷷⷸ⸂⸅橝rĀ;oⷾⷿ愴f»ⷿ耻ª䂪耻º䂺gof;抶r;橖lope;橗;橛ƀclo⸟⸡⸧ò⸁ash耻ø䃸l;折iŬⸯ⸴de耻õ䃵esĀ;aǛ⸺s;樶ml耻ö䃶bar;挽ૡ⹞\0⹽\0⺀⺝\0⺢⺹\0\0⻋ຜ\0⼓\0\0⼫⾼\0⿈rȀ;astЃ⹧⹲຅脀¶;l⹭⹮䂶leìЃɩ⹸\0\0⹻m;櫳;櫽y;䐿rʀcimpt⺋⺏⺓ᡥ⺗nt;䀥od;䀮il;怰enk;怱r;쀀𝔭ƀimo⺨⺰⺴Ā;v⺭⺮䏆;䏕maô੶ne;明ƀ;tv⺿⻀⻈䏀chfork»´;䏖Āau⻏⻟nĀck⻕⻝kĀ;h⇴⻛;愎ö⇴sҀ;abcdemst⻳⻴ᤈ⻹⻽⼄⼆⼊⼎䀫cir;樣ir;樢Āouᵀ⼂;樥;橲n肻±ຝim;樦wo;樧ƀipu⼙⼠⼥ntint;樕f;쀀𝕡nd耻£䂣Ԁ;Eaceinosu່⼿⽁⽄⽇⾁⾉⾒⽾⾶;檳p;檷uå໙Ā;c໎⽌̀;acens່⽙⽟⽦⽨⽾pproø⽃urlyeñ໙ñ໎ƀaes⽯⽶⽺pprox;檹qq;檵im;拨iíໟmeĀ;s⾈ຮ怲ƀEas⽸⾐⽺ð⽵ƀdfp໬⾙⾯ƀals⾠⾥⾪lar;挮ine;挒urf;挓Ā;t໻⾴ï໻rel;抰Āci⿀⿅r;쀀𝓅;䏈ncsp;怈̀fiopsu⿚⋢⿟⿥⿫⿱r;쀀𝔮pf;쀀𝕢rime;恗cr;쀀𝓆ƀaeo⿸〉〓tĀei⿾々rnionóڰnt;樖stĀ;e【】䀿ñἙô༔઀ABHabcdefhilmnoprstux぀けさすムㄎㄫㅇㅢㅲㆎ㈆㈕㈤㈩㉘㉮㉲㊐㊰㊷ƀartぇおがròႳòϝail;検aròᱥar;楤΀cdenqrtとふへみわゔヌĀeuねぱ;쀀∽̱te;䅕iãᅮmptyv;榳gȀ;del࿑らるろ;榒;榥å࿑uo耻»䂻rր;abcfhlpstw࿜ガクシスゼゾダッデナp;極Ā;f࿠ゴs;椠;椳s;椞ë≝ð✮l;楅im;楴l;憣;憝Āaiパフil;椚oĀ;nホボ戶aló༞ƀabrョリヮrò៥rk;杳ĀakンヽcĀekヹ・;䁽;䁝Āes㄂㄄;榌lĀduㄊㄌ;榎;榐Ȁaeuyㄗㄜㄧㄩron;䅙Ādiㄡㄥil;䅗ì࿲âヺ;䑀Ȁclqsㄴㄷㄽㅄa;椷dhar;楩uoĀ;rȎȍh;憳ƀacgㅎㅟངlȀ;ipsླྀㅘㅛႜnåႻarôྩt;断ƀilrㅩဣㅮsht;楽;쀀𝔯ĀaoㅷㆆrĀduㅽㅿ»ѻĀ;l႑ㆄ;楬Ā;vㆋㆌ䏁;䏱ƀgns㆕ㇹㇼht̀ahlrstㆤㆰ㇂㇘㇤㇮rrowĀ;t࿜ㆭaéトarpoonĀduㆻㆿowîㅾp»႒eftĀah㇊㇐rrowó࿪arpoonóՑightarrows;應quigarro÷ニhreetimes;拌g;䋚ingdotseñἲƀahm㈍㈐㈓rò࿪aòՑ;怏oustĀ;a㈞㈟掱che»㈟mid;櫮Ȁabpt㈲㈽㉀㉒Ānr㈷㈺g;柭r;懾rëဃƀafl㉇㉊㉎r;榆;쀀𝕣us;樮imes;樵Āap㉝㉧rĀ;g㉣㉤䀩t;榔olint;樒arò㇣Ȁachq㉻㊀Ⴜ㊅quo;怺r;쀀𝓇Ābu・㊊oĀ;rȔȓƀhir㊗㊛㊠reåㇸmes;拊iȀ;efl㊪ၙᠡ㊫方tri;槎luhar;楨;愞ൡ㋕㋛㋟㌬㌸㍱\0㍺㎤\0\0㏬㏰\0㐨㑈㑚㒭㒱㓊㓱\0㘖\0\0㘳cute;䅛quï➺Ԁ;Eaceinpsyᇭ㋳㋵㋿㌂㌋㌏㌟㌦㌩;檴ǰ㋺\0㋼;檸on;䅡uåᇾĀ;dᇳ㌇il;䅟rc;䅝ƀEas㌖㌘㌛;檶p;檺im;择olint;樓iíሄ;䑁otƀ;be㌴ᵇ㌵担;橦΀Aacmstx㍆㍊㍗㍛㍞㍣㍭rr;懘rĀhr㍐㍒ë∨Ā;oਸ਼਴t耻§䂧i;䀻war;椩mĀin㍩ðnuóñt;朶rĀ;o㍶⁕쀀𝔰Ȁacoy㎂㎆㎑㎠rp;景Āhy㎋㎏cy;䑉;䑈rtɭ㎙\0\0㎜iäᑤaraì⹯耻­䂭Āgm㎨㎴maƀ;fv㎱㎲㎲䏃;䏂Ѐ;deglnprካ㏅㏉㏎㏖㏞㏡㏦ot;橪Ā;q኱ኰĀ;E㏓㏔檞;檠Ā;E㏛㏜檝;檟e;扆lus;樤arr;楲aròᄽȀaeit㏸㐈㐏㐗Āls㏽㐄lsetmé㍪hp;樳parsl;槤Ādlᑣ㐔e;挣Ā;e㐜㐝檪Ā;s㐢㐣檬;쀀⪬︀ƀflp㐮㐳㑂tcy;䑌Ā;b㐸㐹䀯Ā;a㐾㐿槄r;挿f;쀀𝕤aĀdr㑍ЂesĀ;u㑔㑕晠it»㑕ƀcsu㑠㑹㒟Āau㑥㑯pĀ;sᆈ㑫;쀀⊓︀pĀ;sᆴ㑵;쀀⊔︀uĀbp㑿㒏ƀ;esᆗᆜ㒆etĀ;eᆗ㒍ñᆝƀ;esᆨᆭ㒖etĀ;eᆨ㒝ñᆮƀ;afᅻ㒦ְrť㒫ֱ»ᅼaròᅈȀcemt㒹㒾㓂㓅r;쀀𝓈tmîñiì㐕aræᆾĀar㓎㓕rĀ;f㓔ឿ昆Āan㓚㓭ightĀep㓣㓪psiloîỠhé⺯s»⡒ʀbcmnp㓻㕞ሉ㖋㖎Ҁ;Edemnprs㔎㔏㔑㔕㔞㔣㔬㔱㔶抂;櫅ot;檽Ā;dᇚ㔚ot;櫃ult;櫁ĀEe㔨㔪;櫋;把lus;檿arr;楹ƀeiu㔽㕒㕕tƀ;en㔎㕅㕋qĀ;qᇚ㔏eqĀ;q㔫㔨m;櫇Ābp㕚㕜;櫕;櫓c̀;acensᇭ㕬㕲㕹㕻㌦pproø㋺urlyeñᇾñᇳƀaes㖂㖈㌛pproø㌚qñ㌗g;晪ڀ123;Edehlmnps㖩㖬㖯ሜ㖲㖴㗀㗉㗕㗚㗟㗨㗭耻¹䂹耻²䂲耻³䂳;櫆Āos㖹㖼t;檾ub;櫘Ā;dሢ㗅ot;櫄sĀou㗏㗒l;柉b;櫗arr;楻ult;櫂ĀEe㗤㗦;櫌;抋lus;櫀ƀeiu㗴㘉㘌tƀ;enሜ㗼㘂qĀ;qሢ㖲eqĀ;q㗧㗤m;櫈Ābp㘑㘓;櫔;櫖ƀAan㘜㘠㘭rr;懙rĀhr㘦㘨ë∮Ā;oਫ਩war;椪lig耻ß䃟௡㙑㙝㙠ዎ㙳㙹\0㙾㛂\0\0\0\0\0㛛㜃\0㜉㝬\0\0\0㞇ɲ㙖\0\0㙛get;挖;䏄rë๟ƀaey㙦㙫㙰ron;䅥dil;䅣;䑂lrec;挕r;쀀𝔱Ȁeiko㚆㚝㚵㚼ǲ㚋\0㚑eĀ4fኄኁaƀ;sv㚘㚙㚛䎸ym;䏑Ācn㚢㚲kĀas㚨㚮pproø዁im»ኬsðኞĀas㚺㚮ð዁rn耻þ䃾Ǭ̟㛆⋧es膀×;bd㛏㛐㛘䃗Ā;aᤏ㛕r;樱;樰ƀeps㛡㛣㜀á⩍Ȁ;bcf҆㛬㛰㛴ot;挶ir;櫱Ā;o㛹㛼쀀𝕥rk;櫚á㍢rime;怴ƀaip㜏㜒㝤dåቈ΀adempst㜡㝍㝀㝑㝗㝜㝟ngleʀ;dlqr㜰㜱㜶㝀㝂斵own»ᶻeftĀ;e⠀㜾ñम;扜ightĀ;e㊪㝋ñၚot;旬inus;樺lus;樹b;槍ime;樻ezium;揢ƀcht㝲㝽㞁Āry㝷㝻;쀀𝓉;䑆cy;䑛rok;䅧Āio㞋㞎xô᝷headĀlr㞗㞠eftarro÷ࡏightarrow»ཝऀAHabcdfghlmoprstuw㟐㟓㟗㟤㟰㟼㠎㠜㠣㠴㡑㡝㡫㢩㣌㣒㣪㣶ròϭar;楣Ācr㟜㟢ute耻ú䃺òᅐrǣ㟪\0㟭y;䑞ve;䅭Āiy㟵㟺rc耻û䃻;䑃ƀabh㠃㠆㠋ròᎭlac;䅱aòᏃĀir㠓㠘sht;楾;쀀𝔲rave耻ù䃹š㠧㠱rĀlr㠬㠮»ॗ»ႃlk;斀Āct㠹㡍ɯ㠿\0\0㡊rnĀ;e㡅㡆挜r»㡆op;挏ri;旸Āal㡖㡚cr;䅫肻¨͉Āgp㡢㡦on;䅳f;쀀𝕦̀adhlsuᅋ㡸㡽፲㢑㢠ownáᎳarpoonĀlr㢈㢌efô㠭ighô㠯iƀ;hl㢙㢚㢜䏅»ᏺon»㢚parrows;懈ƀcit㢰㣄㣈ɯ㢶\0\0㣁rnĀ;e㢼㢽挝r»㢽op;挎ng;䅯ri;旹cr;쀀𝓊ƀdir㣙㣝㣢ot;拰lde;䅩iĀ;f㜰㣨»᠓Āam㣯㣲rò㢨l耻ü䃼angle;榧ހABDacdeflnoprsz㤜㤟㤩㤭㦵㦸㦽㧟㧤㧨㧳㧹㧽㨁㨠ròϷarĀ;v㤦㤧櫨;櫩asèϡĀnr㤲㤷grt;榜΀eknprst㓣㥆㥋㥒㥝㥤㦖appá␕othinçẖƀhir㓫⻈㥙opô⾵Ā;hᎷ㥢ïㆍĀiu㥩㥭gmá㎳Ābp㥲㦄setneqĀ;q㥽㦀쀀⊊︀;쀀⫋︀setneqĀ;q㦏㦒쀀⊋︀;쀀⫌︀Āhr㦛㦟etá㚜iangleĀlr㦪㦯eft»थight»ၑy;䐲ash»ံƀelr㧄㧒㧗ƀ;beⷪ㧋㧏ar;抻q;扚lip;拮Ābt㧜ᑨaòᑩr;쀀𝔳tré㦮suĀbp㧯㧱»ജ»൙pf;쀀𝕧roð໻tré㦴Ācu㨆㨋r;쀀𝓋Ābp㨐㨘nĀEe㦀㨖»㥾nĀEe㦒㨞»㦐igzag;榚΀cefoprs㨶㨻㩖㩛㩔㩡㩪irc;䅵Ādi㩀㩑Ābg㩅㩉ar;機eĀ;qᗺ㩏;扙erp;愘r;쀀𝔴pf;쀀𝕨Ā;eᑹ㩦atèᑹcr;쀀𝓌ૣណ㪇\0㪋\0㪐㪛\0\0㪝㪨㪫㪯\0\0㫃㫎\0㫘ៜ៟tré៑r;쀀𝔵ĀAa㪔㪗ròσrò৶;䎾ĀAa㪡㪤ròθrò৫að✓is;拻ƀdptឤ㪵㪾Āfl㪺ឩ;쀀𝕩imåឲĀAa㫇㫊ròώròਁĀcq㫒ីr;쀀𝓍Āpt៖㫜ré។Ѐacefiosu㫰㫽㬈㬌㬑㬕㬛㬡cĀuy㫶㫻te耻ý䃽;䑏Āiy㬂㬆rc;䅷;䑋n耻¥䂥r;쀀𝔶cy;䑗pf;쀀𝕪cr;쀀𝓎Ācm㬦㬩y;䑎l耻ÿ䃿Ԁacdefhiosw㭂㭈㭔㭘㭤㭩㭭㭴㭺㮀cute;䅺Āay㭍㭒ron;䅾;䐷ot;䅼Āet㭝㭡træᕟa;䎶r;쀀𝔷cy;䐶grarr;懝pf;쀀𝕫cr;쀀𝓏Ājn㮅㮇;怍j;怌`.split(``).map(e=>e.charCodeAt(0))),at=new Uint16Array(`Ȁaglq	\x1Bɭ\0\0p;䀦os;䀧t;䀾t;䀼uot;䀢`.split(``).map(e=>e.charCodeAt(0))),ot=new Map([[0,65533],[128,8364],[130,8218],[131,402],[132,8222],[133,8230],[134,8224],[135,8225],[136,710],[137,8240],[138,352],[139,8249],[140,338],[142,381],[145,8216],[146,8217],[147,8220],[148,8221],[149,8226],[150,8211],[151,8212],[152,732],[153,8482],[154,353],[155,8250],[156,339],[158,382],[159,376]]),st=String.fromCodePoint??function(e){let t=``;return e>65535&&(e-=65536,t+=String.fromCharCode(e>>>10&1023|55296),e=56320|e&1023),t+=String.fromCharCode(e),t};function ct(e){return e>=55296&&e<=57343||e>1114111?65533:ot.get(e)??e}var w;(function(e){e[e.NUM=35]=`NUM`,e[e.SEMI=59]=`SEMI`,e[e.EQUALS=61]=`EQUALS`,e[e.ZERO=48]=`ZERO`,e[e.NINE=57]=`NINE`,e[e.LOWER_A=97]=`LOWER_A`,e[e.LOWER_F=102]=`LOWER_F`,e[e.LOWER_X=120]=`LOWER_X`,e[e.LOWER_Z=122]=`LOWER_Z`,e[e.UPPER_A=65]=`UPPER_A`,e[e.UPPER_F=70]=`UPPER_F`,e[e.UPPER_Z=90]=`UPPER_Z`})(w||={});var lt=32,T;(function(e){e[e.VALUE_LENGTH=49152]=`VALUE_LENGTH`,e[e.BRANCH_LENGTH=16256]=`BRANCH_LENGTH`,e[e.JUMP_TABLE=127]=`JUMP_TABLE`})(T||={});function ut(e){return e>=w.ZERO&&e<=w.NINE}function dt(e){return e>=w.UPPER_A&&e<=w.UPPER_F||e>=w.LOWER_A&&e<=w.LOWER_F}function ft(e){return e>=w.UPPER_A&&e<=w.UPPER_Z||e>=w.LOWER_A&&e<=w.LOWER_Z||ut(e)}function pt(e){return e===w.EQUALS||ft(e)}var E;(function(e){e[e.EntityStart=0]=`EntityStart`,e[e.NumericStart=1]=`NumericStart`,e[e.NumericDecimal=2]=`NumericDecimal`,e[e.NumericHex=3]=`NumericHex`,e[e.NamedEntity=4]=`NamedEntity`})(E||={});var D;(function(e){e[e.Legacy=0]=`Legacy`,e[e.Strict=1]=`Strict`,e[e.Attribute=2]=`Attribute`})(D||={});var mt=class{constructor(e,t,n){this.decodeTree=e,this.emitCodePoint=t,this.errors=n,this.state=E.EntityStart,this.consumed=1,this.result=0,this.treeIndex=0,this.excess=1,this.decodeMode=D.Strict}startEntity(e){this.decodeMode=e,this.state=E.EntityStart,this.result=0,this.treeIndex=0,this.excess=1,this.consumed=1}write(e,t){switch(this.state){case E.EntityStart:return e.charCodeAt(t)===w.NUM?(this.state=E.NumericStart,this.consumed+=1,this.stateNumericStart(e,t+1)):(this.state=E.NamedEntity,this.stateNamedEntity(e,t));case E.NumericStart:return this.stateNumericStart(e,t);case E.NumericDecimal:return this.stateNumericDecimal(e,t);case E.NumericHex:return this.stateNumericHex(e,t);case E.NamedEntity:return this.stateNamedEntity(e,t)}}stateNumericStart(e,t){return t>=e.length?-1:(e.charCodeAt(t)|lt)===w.LOWER_X?(this.state=E.NumericHex,this.consumed+=1,this.stateNumericHex(e,t+1)):(this.state=E.NumericDecimal,this.stateNumericDecimal(e,t))}addToNumericResult(e,t,n,r){if(t!==n){let i=n-t;this.result=this.result*r**+i+parseInt(e.substr(t,i),r),this.consumed+=i}}stateNumericHex(e,t){let n=t;for(;t<e.length;){let r=e.charCodeAt(t);if(ut(r)||dt(r))t+=1;else return this.addToNumericResult(e,n,t,16),this.emitNumericEntity(r,3)}return this.addToNumericResult(e,n,t,16),-1}stateNumericDecimal(e,t){let n=t;for(;t<e.length;){let r=e.charCodeAt(t);if(ut(r))t+=1;else return this.addToNumericResult(e,n,t,10),this.emitNumericEntity(r,2)}return this.addToNumericResult(e,n,t,10),-1}emitNumericEntity(e,t){var n;if(this.consumed<=t)return(n=this.errors)==null||n.absenceOfDigitsInNumericCharacterReference(this.consumed),0;if(e===w.SEMI)this.consumed+=1;else if(this.decodeMode===D.Strict)return 0;return this.emitCodePoint(ct(this.result),this.consumed),this.errors&&(e!==w.SEMI&&this.errors.missingSemicolonAfterCharacterReference(),this.errors.validateNumericCharacterReference(this.result)),this.consumed}stateNamedEntity(e,t){let{decodeTree:n}=this,r=n[this.treeIndex],i=(r&T.VALUE_LENGTH)>>14;for(;t<e.length;t++,this.excess++){let a=e.charCodeAt(t);if(this.treeIndex=gt(n,r,this.treeIndex+Math.max(1,i),a),this.treeIndex<0)return this.result===0||this.decodeMode===D.Attribute&&(i===0||pt(a))?0:this.emitNotTerminatedNamedEntity();if(r=n[this.treeIndex],i=(r&T.VALUE_LENGTH)>>14,i!==0){if(a===w.SEMI)return this.emitNamedEntityData(this.treeIndex,i,this.consumed+this.excess);this.decodeMode!==D.Strict&&(this.result=this.treeIndex,this.consumed+=this.excess,this.excess=0)}}return-1}emitNotTerminatedNamedEntity(){var e;let{result:t,decodeTree:n}=this,r=(n[t]&T.VALUE_LENGTH)>>14;return this.emitNamedEntityData(t,r,this.consumed),(e=this.errors)==null||e.missingSemicolonAfterCharacterReference(),this.consumed}emitNamedEntityData(e,t,n){let{decodeTree:r}=this;return this.emitCodePoint(t===1?r[e]&~T.VALUE_LENGTH:r[e+1],n),t===3&&this.emitCodePoint(r[e+2],n),n}end(){var e;switch(this.state){case E.NamedEntity:return this.result!==0&&(this.decodeMode!==D.Attribute||this.result===this.treeIndex)?this.emitNotTerminatedNamedEntity():0;case E.NumericDecimal:return this.emitNumericEntity(0,2);case E.NumericHex:return this.emitNumericEntity(0,3);case E.NumericStart:return(e=this.errors)==null||e.absenceOfDigitsInNumericCharacterReference(this.consumed),0;case E.EntityStart:return 0}}};function ht(e){let t=``,n=new mt(e,e=>t+=st(e));return function(e,r){let i=0,a=0;for(;(a=e.indexOf(`&`,a))>=0;){t+=e.slice(i,a),n.startEntity(r);let o=n.write(e,a+1);if(o<0){i=a+n.end();break}i=a+o,a=o===0?i+1:i}let o=t+e.slice(i);return t=``,o}}function gt(e,t,n,r){let i=(t&T.BRANCH_LENGTH)>>7,a=t&T.JUMP_TABLE;if(i===0)return a!==0&&r===a?n:-1;if(a){let t=r-a;return t<0||t>=i?-1:e[n+t]-1}let o=n,s=o+i-1;for(;o<=s;){let t=o+s>>>1,n=e[t];if(n<r)o=t+1;else if(n>r)s=t-1;else return e[t+i]}return-1}var _t=ht(it);ht(at);function vt(e,t=D.Legacy){return _t(e,t)}var yt=e({arrayReplaceAt:()=>wt,assign:()=>O,escapeHtml:()=>A,escapeRE:()=>Lt,fromCodePoint:()=>Et,has:()=>Ct,isMdAsciiPunct:()=>P,isPunctChar:()=>N,isSpace:()=>j,isString:()=>xt,isValidEntityCode:()=>Tt,isWhiteSpace:()=>M,lib:()=>zt,normalizeReference:()=>Rt,unescapeAll:()=>k,unescapeMd:()=>jt});function bt(e){return Object.prototype.toString.call(e)}function xt(e){return bt(e)===`[object String]`}var St=Object.prototype.hasOwnProperty;function Ct(e,t){return St.call(e,t)}function O(e){return Array.prototype.slice.call(arguments,1).forEach(function(t){if(t){if(typeof t!=`object`)throw TypeError(t+`must be object`);Object.keys(t).forEach(function(n){e[n]=t[n]})}}),e}function wt(e,t,n){return[].concat(e.slice(0,t),n,e.slice(t+1))}function Tt(e){return!(e>=55296&&e<=57343||e>=64976&&e<=65007||(e&65535)==65535||(e&65535)==65534||e>=0&&e<=8||e===11||e>=14&&e<=31||e>=127&&e<=159||e>1114111)}function Et(e){if(e>65535){e-=65536;let t=55296+(e>>10),n=56320+(e&1023);return String.fromCharCode(t,n)}return String.fromCharCode(e)}var Dt=/\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g,Ot=RegExp(Dt.source+`|&([a-z#][a-z0-9]{1,31});`,`gi`),kt=/^#((?:x[a-f0-9]{1,8}|[0-9]{1,8}))$/i;function At(e,t){if(t.charCodeAt(0)===35&&kt.test(t)){let n=t[1].toLowerCase()===`x`?parseInt(t.slice(2),16):parseInt(t.slice(1),10);return Tt(n)?Et(n):e}let n=vt(e);return n===e?e:n}function jt(e){return e.indexOf(`\\`)<0?e:e.replace(Dt,`$1`)}function k(e){return e.indexOf(`\\`)<0&&e.indexOf(`&`)<0?e:e.replace(Ot,function(e,t,n){return t||At(e,n)})}var Mt=/[&<>"]/,Nt=/[&<>"]/g,Pt={"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`};function Ft(e){return Pt[e]}function A(e){return Mt.test(e)?e.replace(Nt,Ft):e}var It=/[.?*+^$[\]\\(){}|-]/g;function Lt(e){return e.replace(It,`\\$&`)}function j(e){switch(e){case 9:case 32:return!0}return!1}function M(e){if(e>=8192&&e<=8202)return!0;switch(e){case 9:case 10:case 11:case 12:case 13:case 32:case 160:case 5760:case 8239:case 8287:case 12288:return!0}return!1}function N(e){return et.test(e)||tt.test(e)}function P(e){switch(e){case 33:case 34:case 35:case 36:case 37:case 38:case 39:case 40:case 41:case 42:case 43:case 44:case 45:case 46:case 47:case 58:case 59:case 60:case 61:case 62:case 63:case 64:case 91:case 92:case 93:case 94:case 95:case 96:case 123:case 124:case 125:case 126:return!0;default:return!1}}function Rt(e){return e=e.trim().replace(/\s+/g,` `),e.toLowerCase().toUpperCase()}var zt={mdurl:Xe,ucmicro:rt};function Bt(e,t,n){let r,i,a,o,s=e.posMax,c=e.pos;for(e.pos=t+1,r=1;e.pos<s;){if(a=e.src.charCodeAt(e.pos),a===93&&(r--,r===0)){i=!0;break}if(o=e.pos,e.md.inline.skipToken(e),a===91){if(o===e.pos-1)r++;else if(n)return e.pos=c,-1}}let l=-1;return i&&(l=e.pos),e.pos=c,l}function Vt(e,t,n){let r,i=t,a={ok:!1,pos:0,str:``};if(e.charCodeAt(i)===60){for(i++;i<n;){if(r=e.charCodeAt(i),r===10||r===60)return a;if(r===62)return a.pos=i+1,a.str=k(e.slice(t+1,i)),a.ok=!0,a;if(r===92&&i+1<n){i+=2;continue}i++}return a}let o=0;for(;i<n&&(r=e.charCodeAt(i),!(r===32||r<32||r===127));){if(r===92&&i+1<n){if(e.charCodeAt(i+1)===32)break;i+=2;continue}if(r===40&&(o++,o>32))return a;if(r===41){if(o===0)break;o--}i++}return t===i||o!==0?a:(a.str=k(e.slice(t,i)),a.pos=i,a.ok=!0,a)}function Ht(e,t,n,r){let i,a=t,o={ok:!1,can_continue:!1,pos:0,str:``,marker:0};if(r)o.str=r.str,o.marker=r.marker;else{if(a>=n)return o;let r=e.charCodeAt(a);if(r!==34&&r!==39&&r!==40)return o;t++,a++,r===40&&(r=41),o.marker=r}for(;a<n;){if(i=e.charCodeAt(a),i===o.marker)return o.pos=a+1,o.str+=k(e.slice(t,a)),o.ok=!0,o;if(i===40&&o.marker===41)return o;i===92&&a+1<n&&a++,a++}return o.can_continue=!0,o.str+=k(e.slice(t,a)),o}var Ut=e({parseLinkDestination:()=>Vt,parseLinkLabel:()=>Bt,parseLinkTitle:()=>Ht}),F={};F.code_inline=function(e,t,n,r,i){let a=e[t];return`<code`+i.renderAttrs(a)+`>`+A(a.content)+`</code>`},F.code_block=function(e,t,n,r,i){let a=e[t];return`<pre`+i.renderAttrs(a)+`><code>`+A(e[t].content)+`</code></pre>
`},F.fence=function(e,t,n,r,i){let a=e[t],o=a.info?k(a.info).trim():``,s=``,c=``;if(o){let e=o.split(/(\s+)/g);s=e[0],c=e.slice(2).join(``)}let l;if(l=n.highlight&&n.highlight(a.content,s,c)||A(a.content),l.indexOf(`<pre`)===0)return l+`
`;if(o){let e=a.attrIndex(`class`),t=a.attrs?a.attrs.slice():[];e<0?t.push([`class`,n.langPrefix+s]):(t[e]=t[e].slice(),t[e][1]+=` `+n.langPrefix+s);let r={attrs:t};return`<pre><code${i.renderAttrs(r)}>${l}</code></pre>\n`}return`<pre><code${i.renderAttrs(a)}>${l}</code></pre>\n`},F.image=function(e,t,n,r,i){let a=e[t];return a.attrs[a.attrIndex(`alt`)][1]=i.renderInlineAsText(a.children,n,r),i.renderToken(e,t,n)},F.hardbreak=function(e,t,n){return n.xhtmlOut?`<br />
`:`<br>
`},F.softbreak=function(e,t,n){return n.breaks?n.xhtmlOut?`<br />
`:`<br>
`:`
`},F.text=function(e,t){return A(e[t].content)},F.html_block=function(e,t){return e[t].content},F.html_inline=function(e,t){return e[t].content};function I(){this.rules=O({},F)}I.prototype.renderAttrs=function(e){let t,n,r;if(!e.attrs)return``;for(r=``,t=0,n=e.attrs.length;t<n;t++)r+=` `+A(e.attrs[t][0])+`="`+A(e.attrs[t][1])+`"`;return r},I.prototype.renderToken=function(e,t,n){let r=e[t],i=``;if(r.hidden)return``;r.block&&r.nesting!==-1&&t&&e[t-1].hidden&&(i+=`
`),i+=(r.nesting===-1?`</`:`<`)+r.tag,i+=this.renderAttrs(r),r.nesting===0&&n.xhtmlOut&&(i+=` /`);let a=!1;if(r.block&&(a=!0,r.nesting===1&&t+1<e.length)){let n=e[t+1];(n.type===`inline`||n.hidden||n.nesting===-1&&n.tag===r.tag)&&(a=!1)}return i+=a?`>
`:`>`,i},I.prototype.renderInline=function(e,t,n){let r=``,i=this.rules;for(let a=0,o=e.length;a<o;a++){let o=e[a].type;i[o]===void 0?r+=this.renderToken(e,a,t):r+=i[o](e,a,t,n,this)}return r},I.prototype.renderInlineAsText=function(e,t,n){let r=``;for(let i=0,a=e.length;i<a;i++)switch(e[i].type){case`text`:r+=e[i].content;break;case`image`:r+=this.renderInlineAsText(e[i].children,t,n);break;case`html_inline`:case`html_block`:r+=e[i].content;break;case`softbreak`:case`hardbreak`:r+=`
`}return r},I.prototype.render=function(e,t,n){let r=``,i=this.rules;for(let a=0,o=e.length;a<o;a++){let o=e[a].type;o===`inline`?r+=this.renderInline(e[a].children,t,n):i[o]===void 0?r+=this.renderToken(e,a,t,n):r+=i[o](e,a,t,n,this)}return r};function L(){this.__rules__=[],this.__cache__=null}L.prototype.__find__=function(e){for(let t=0;t<this.__rules__.length;t++)if(this.__rules__[t].name===e)return t;return-1},L.prototype.__compile__=function(){let e=this,t=[``];e.__rules__.forEach(function(e){e.enabled&&e.alt.forEach(function(e){t.indexOf(e)<0&&t.push(e)})}),e.__cache__={},t.forEach(function(t){e.__cache__[t]=[],e.__rules__.forEach(function(n){n.enabled&&(t&&n.alt.indexOf(t)<0||e.__cache__[t].push(n.fn))})})},L.prototype.at=function(e,t,n){let r=this.__find__(e),i=n||{};if(r===-1)throw Error(`Parser rule not found: `+e);this.__rules__[r].fn=t,this.__rules__[r].alt=i.alt||[],this.__cache__=null},L.prototype.before=function(e,t,n,r){let i=this.__find__(e),a=r||{};if(i===-1)throw Error(`Parser rule not found: `+e);this.__rules__.splice(i,0,{name:t,enabled:!0,fn:n,alt:a.alt||[]}),this.__cache__=null},L.prototype.after=function(e,t,n,r){let i=this.__find__(e),a=r||{};if(i===-1)throw Error(`Parser rule not found: `+e);this.__rules__.splice(i+1,0,{name:t,enabled:!0,fn:n,alt:a.alt||[]}),this.__cache__=null},L.prototype.push=function(e,t,n){let r=n||{};this.__rules__.push({name:e,enabled:!0,fn:t,alt:r.alt||[]}),this.__cache__=null},L.prototype.enable=function(e,t){Array.isArray(e)||(e=[e]);let n=[];return e.forEach(function(e){let r=this.__find__(e);if(r<0){if(t)return;throw Error(`Rules manager: invalid rule name `+e)}this.__rules__[r].enabled=!0,n.push(e)},this),this.__cache__=null,n},L.prototype.enableOnly=function(e,t){Array.isArray(e)||(e=[e]),this.__rules__.forEach(function(e){e.enabled=!1}),this.enable(e,t)},L.prototype.disable=function(e,t){Array.isArray(e)||(e=[e]);let n=[];return e.forEach(function(e){let r=this.__find__(e);if(r<0){if(t)return;throw Error(`Rules manager: invalid rule name `+e)}this.__rules__[r].enabled=!1,n.push(e)},this),this.__cache__=null,n},L.prototype.getRules=function(e){return this.__cache__===null&&this.__compile__(),this.__cache__[e]||[]};function R(e,t,n){this.type=e,this.tag=t,this.attrs=null,this.map=null,this.nesting=n,this.level=0,this.children=null,this.content=``,this.markup=``,this.info=``,this.meta=null,this.block=!1,this.hidden=!1}R.prototype.attrIndex=function(e){if(!this.attrs)return-1;let t=this.attrs;for(let n=0,r=t.length;n<r;n++)if(t[n][0]===e)return n;return-1},R.prototype.attrPush=function(e){this.attrs?this.attrs.push(e):this.attrs=[e]},R.prototype.attrSet=function(e,t){let n=this.attrIndex(e),r=[e,t];n<0?this.attrPush(r):this.attrs[n]=r},R.prototype.attrGet=function(e){let t=this.attrIndex(e),n=null;return t>=0&&(n=this.attrs[t][1]),n},R.prototype.attrJoin=function(e,t){let n=this.attrIndex(e);n<0?this.attrPush([e,t]):this.attrs[n][1]=this.attrs[n][1]+` `+t};function Wt(e,t,n){this.src=e,this.env=n,this.tokens=[],this.inlineMode=!1,this.md=t}Wt.prototype.Token=R;var Gt=/\r\n?|\n/g,Kt=/\0/g;function qt(e){let t;t=e.src.replace(Gt,`
`),t=t.replace(Kt,`�`),e.src=t}function Jt(e){let t;e.inlineMode?(t=new e.Token(`inline`,``,0),t.content=e.src,t.map=[0,1],t.children=[],e.tokens.push(t)):e.md.block.parse(e.src,e.md,e.env,e.tokens)}function Yt(e){let t=e.tokens;for(let n=0,r=t.length;n<r;n++){let r=t[n];r.type===`inline`&&e.md.inline.parse(r.content,e.md,e.env,r.children)}}function Xt(e){return/^<a[>\s]/i.test(e)}function Zt(e){return/^<\/a\s*>/i.test(e)}function Qt(e){let t=e.tokens;if(e.md.options.linkify)for(let n=0,r=t.length;n<r;n++){if(t[n].type!==`inline`||!e.md.linkify.pretest(t[n].content))continue;let r=t[n].children,i=0;for(let a=r.length-1;a>=0;a--){let o=r[a];if(o.type===`link_close`){for(a--;r[a].level!==o.level&&r[a].type!==`link_open`;)a--;continue}if(o.type===`html_inline`&&(Xt(o.content)&&i>0&&i--,Zt(o.content)&&i++),!(i>0)&&o.type===`text`&&e.md.linkify.test(o.content)){let i=o.content,s=e.md.linkify.match(i),c=[],l=o.level,u=0;s.length>0&&s[0].index===0&&a>0&&r[a-1].type===`text_special`&&(s=s.slice(1));for(let t=0;t<s.length;t++){let n=s[t].url,r=e.md.normalizeLink(n);if(!e.md.validateLink(r))continue;let a=s[t].text;a=s[t].schema?s[t].schema===`mailto:`&&!/^mailto:/i.test(a)?e.md.normalizeLinkText(`mailto:`+a).replace(/^mailto:/,``):e.md.normalizeLinkText(a):e.md.normalizeLinkText(`http://`+a).replace(/^http:\/\//,``);let o=s[t].index;if(o>u){let t=new e.Token(`text`,``,0);t.content=i.slice(u,o),t.level=l,c.push(t)}let d=new e.Token(`link_open`,`a`,1);d.attrs=[[`href`,r]],d.level=l++,d.markup=`linkify`,d.info=`auto`,c.push(d);let f=new e.Token(`text`,``,0);f.content=a,f.level=l,c.push(f);let p=new e.Token(`link_close`,`a`,-1);p.level=--l,p.markup=`linkify`,p.info=`auto`,c.push(p),u=s[t].lastIndex}if(u<i.length){let t=new e.Token(`text`,``,0);t.content=i.slice(u),t.level=l,c.push(t)}t[n].children=r=wt(r,a,c)}}}}var $t=/\+-|\.\.|\?\?\?\?|!!!!|,,|--/,en=/\((c|tm|r)\)/i,tn=/\((c|tm|r)\)/gi,nn={c:`©`,r:`®`,tm:`™`};function rn(e,t){return nn[t.toLowerCase()]}function an(e){let t=0;for(let n=e.length-1;n>=0;n--){let r=e[n];r.type===`text`&&!t&&(r.content=r.content.replace(tn,rn)),r.type===`link_open`&&r.info===`auto`&&t--,r.type===`link_close`&&r.info===`auto`&&t++}}function on(e){let t=0;for(let n=e.length-1;n>=0;n--){let r=e[n];r.type===`text`&&!t&&$t.test(r.content)&&(r.content=r.content.replace(/\+-/g,`±`).replace(/\.{2,}/g,`…`).replace(/([?!])…/g,`$1..`).replace(/([?!]){4,}/g,`$1$1$1`).replace(/,{2,}/g,`,`).replace(/(^|[^-])---(?=[^-]|$)/gm,`$1—`).replace(/(^|\s)--(?=\s|$)/gm,`$1–`).replace(/(^|[^-\s])--(?=[^-\s]|$)/gm,`$1–`)),r.type===`link_open`&&r.info===`auto`&&t--,r.type===`link_close`&&r.info===`auto`&&t++}}function sn(e){let t;if(e.md.options.typographer)for(t=e.tokens.length-1;t>=0;t--)e.tokens[t].type===`inline`&&(en.test(e.tokens[t].content)&&an(e.tokens[t].children),$t.test(e.tokens[t].content)&&on(e.tokens[t].children))}var cn=/['"]/,ln=/['"]/g,un=`’`;function z(e,t,n){return e.slice(0,t)+n+e.slice(t+1)}function dn(e,t){let n,r=[];for(let i=0;i<e.length;i++){let a=e[i],o=e[i].level;for(n=r.length-1;n>=0&&!(r[n].level<=o);n--);if(r.length=n+1,a.type!==`text`)continue;let s=a.content,c=0,l=s.length;OUTER:for(;c<l;){ln.lastIndex=c;let u=ln.exec(s);if(!u)break;let d=!0,f=!0;c=u.index+1;let p=u[0]===`'`,m=32;if(u.index-1>=0)m=s.charCodeAt(u.index-1);else for(n=i-1;n>=0&&e[n].type!==`softbreak`&&e[n].type!==`hardbreak`;n--)if(e[n].content){m=e[n].content.charCodeAt(e[n].content.length-1);break}let h=32;if(c<l)h=s.charCodeAt(c);else for(n=i+1;n<e.length&&e[n].type!==`softbreak`&&e[n].type!==`hardbreak`;n++)if(e[n].content){h=e[n].content.charCodeAt(0);break}let g=P(m)||N(String.fromCharCode(m)),_=P(h)||N(String.fromCharCode(h)),v=M(m),y=M(h);if(y?d=!1:_&&(v||g||(d=!1)),v?f=!1:g&&(y||_||(f=!1)),h===34&&u[0]===`"`&&m>=48&&m<=57&&(f=d=!1),d&&f&&(d=g,f=_),!d&&!f){p&&(a.content=z(a.content,u.index,un));continue}if(f)for(n=r.length-1;n>=0;n--){let d=r[n];if(r[n].level<o)break;if(d.single===p&&r[n].level===o){d=r[n];let o,f;p?(o=t.md.options.quotes[2],f=t.md.options.quotes[3]):(o=t.md.options.quotes[0],f=t.md.options.quotes[1]),a.content=z(a.content,u.index,f),e[d.token].content=z(e[d.token].content,d.pos,o),c+=f.length-1,d.token===i&&(c+=o.length-1),s=a.content,l=s.length,r.length=n;continue OUTER}}d?r.push({token:i,pos:u.index,single:p,level:o}):f&&p&&(a.content=z(a.content,u.index,un))}}}function fn(e){if(e.md.options.typographer)for(let t=e.tokens.length-1;t>=0;t--)e.tokens[t].type!==`inline`||!cn.test(e.tokens[t].content)||dn(e.tokens[t].children,e)}function pn(e){let t,n,r=e.tokens,i=r.length;for(let e=0;e<i;e++){if(r[e].type!==`inline`)continue;let i=r[e].children,a=i.length;for(t=0;t<a;t++)i[t].type===`text_special`&&(i[t].type=`text`);for(t=n=0;t<a;t++)i[t].type===`text`&&t+1<a&&i[t+1].type===`text`?i[t+1].content=i[t].content+i[t+1].content:(t!==n&&(i[n]=i[t]),n++);t!==n&&(i.length=n)}}var mn=[[`normalize`,qt],[`block`,Jt],[`inline`,Yt],[`linkify`,Qt],[`replacements`,sn],[`smartquotes`,fn],[`text_join`,pn]];function hn(){this.ruler=new L;for(let e=0;e<mn.length;e++)this.ruler.push(mn[e][0],mn[e][1])}hn.prototype.process=function(e){let t=this.ruler.getRules(``);for(let n=0,r=t.length;n<r;n++)t[n](e)},hn.prototype.State=Wt;function B(e,t,n,r){this.src=e,this.md=t,this.env=n,this.tokens=r,this.bMarks=[],this.eMarks=[],this.tShift=[],this.sCount=[],this.bsCount=[],this.blkIndent=0,this.line=0,this.lineMax=0,this.tight=!1,this.ddIndent=-1,this.listIndent=-1,this.parentType=`root`,this.level=0;let i=this.src;for(let e=0,t=0,n=0,r=0,a=i.length,o=!1;t<a;t++){let s=i.charCodeAt(t);if(!o){if(j(s)){n++,s===9?r+=4-r%4:r++;continue}o=!0}(s===10||t===a-1)&&(s!==10&&t++,this.bMarks.push(e),this.eMarks.push(t),this.tShift.push(n),this.sCount.push(r),this.bsCount.push(0),o=!1,n=0,r=0,e=t+1)}this.bMarks.push(i.length),this.eMarks.push(i.length),this.tShift.push(0),this.sCount.push(0),this.bsCount.push(0),this.lineMax=this.bMarks.length-1}B.prototype.push=function(e,t,n){let r=new R(e,t,n);return r.block=!0,n<0&&this.level--,r.level=this.level,n>0&&this.level++,this.tokens.push(r),r},B.prototype.isEmpty=function(e){return this.bMarks[e]+this.tShift[e]>=this.eMarks[e]},B.prototype.skipEmptyLines=function(e){for(let t=this.lineMax;e<t&&!(this.bMarks[e]+this.tShift[e]<this.eMarks[e]);e++);return e},B.prototype.skipSpaces=function(e){for(let t=this.src.length;e<t&&j(this.src.charCodeAt(e));e++);return e},B.prototype.skipSpacesBack=function(e,t){if(e<=t)return e;for(;e>t;)if(!j(this.src.charCodeAt(--e)))return e+1;return e},B.prototype.skipChars=function(e,t){for(let n=this.src.length;e<n&&this.src.charCodeAt(e)===t;e++);return e},B.prototype.skipCharsBack=function(e,t,n){if(e<=n)return e;for(;e>n;)if(t!==this.src.charCodeAt(--e))return e+1;return e},B.prototype.getLines=function(e,t,n,r){if(e>=t)return``;let i=Array(t-e);for(let a=0,o=e;o<t;o++,a++){let e=0,s=this.bMarks[o],c=s,l;for(l=o+1<t||r?this.eMarks[o]+1:this.eMarks[o];c<l&&e<n;){let t=this.src.charCodeAt(c);if(j(t))t===9?e+=4-(e+this.bsCount[o])%4:e++;else if(c-s<this.tShift[o])e++;else break;c++}e>n?i[a]=Array(e-n+1).join(` `)+this.src.slice(c,l):i[a]=this.src.slice(c,l)}return i.join(``)},B.prototype.Token=R;var gn=65536;function _n(e,t){let n=e.bMarks[t]+e.tShift[t],r=e.eMarks[t];return e.src.slice(n,r)}function vn(e){let t=[],n=e.length,r=0,i=e.charCodeAt(r),a=!1,o=0,s=``;for(;r<n;)i===124&&(a?(s+=e.substring(o,r-1),o=r):(t.push(s+e.substring(o,r)),s=``,o=r+1)),a=i===92,r++,i=e.charCodeAt(r);return t.push(s+e.substring(o)),t}function yn(e,t,n,r){if(t+2>n)return!1;let i=t+1;if(e.sCount[i]<e.blkIndent||e.sCount[i]-e.blkIndent>=4)return!1;let a=e.bMarks[i]+e.tShift[i];if(a>=e.eMarks[i])return!1;let o=e.src.charCodeAt(a++);if(o!==124&&o!==45&&o!==58||a>=e.eMarks[i])return!1;let s=e.src.charCodeAt(a++);if(s!==124&&s!==45&&s!==58&&!j(s)||o===45&&j(s))return!1;for(;a<e.eMarks[i];){let t=e.src.charCodeAt(a);if(t!==124&&t!==45&&t!==58&&!j(t))return!1;a++}let c=_n(e,t+1),l=c.split(`|`),u=[];for(let e=0;e<l.length;e++){let t=l[e].trim();if(!t){if(e===0||e===l.length-1)continue;return!1}if(!/^:?-+:?$/.test(t))return!1;t.charCodeAt(t.length-1)===58?u.push(t.charCodeAt(0)===58?`center`:`right`):t.charCodeAt(0)===58?u.push(`left`):u.push(``)}if(c=_n(e,t).trim(),c.indexOf(`|`)===-1||e.sCount[t]-e.blkIndent>=4)return!1;l=vn(c),l.length&&l[0]===``&&l.shift(),l.length&&l[l.length-1]===``&&l.pop();let d=l.length;if(d===0||d!==u.length)return!1;if(r)return!0;let f=e.parentType;e.parentType=`table`;let p=e.md.block.ruler.getRules(`blockquote`),m=e.push(`table_open`,`table`,1),h=[t,0];m.map=h;let g=e.push(`thead_open`,`thead`,1);g.map=[t,t+1];let _=e.push(`tr_open`,`tr`,1);_.map=[t,t+1];for(let t=0;t<l.length;t++){let n=e.push(`th_open`,`th`,1);u[t]&&(n.attrs=[[`style`,`text-align:`+u[t]]]);let r=e.push(`inline`,``,0);r.content=l[t].trim(),r.children=[],e.push(`th_close`,`th`,-1)}e.push(`tr_close`,`tr`,-1),e.push(`thead_close`,`thead`,-1);let v,y=0;for(i=t+2;i<n&&!(e.sCount[i]<e.blkIndent);i++){let r=!1;for(let t=0,a=p.length;t<a;t++)if(p[t](e,i,n,!0)){r=!0;break}if(r||(c=_n(e,i).trim(),!c)||e.sCount[i]-e.blkIndent>=4||(l=vn(c),l.length&&l[0]===``&&l.shift(),l.length&&l[l.length-1]===``&&l.pop(),y+=d-l.length,y>gn))break;if(i===t+2){let n=e.push(`tbody_open`,`tbody`,1);n.map=v=[t+2,0]}let a=e.push(`tr_open`,`tr`,1);a.map=[i,i+1];for(let t=0;t<d;t++){let n=e.push(`td_open`,`td`,1);u[t]&&(n.attrs=[[`style`,`text-align:`+u[t]]]);let r=e.push(`inline`,``,0);r.content=l[t]?l[t].trim():``,r.children=[],e.push(`td_close`,`td`,-1)}e.push(`tr_close`,`tr`,-1)}return v&&(e.push(`tbody_close`,`tbody`,-1),v[1]=i),e.push(`table_close`,`table`,-1),h[1]=i,e.parentType=f,e.line=i,!0}function bn(e,t,n){if(e.sCount[t]-e.blkIndent<4)return!1;let r=t+1,i=r;for(;r<n;){if(e.isEmpty(r)){r++;continue}if(e.sCount[r]-e.blkIndent>=4){r++,i=r;continue}break}e.line=i;let a=e.push(`code_block`,`code`,0);return a.content=e.getLines(t,i,4+e.blkIndent,!1)+`
`,a.map=[t,e.line],!0}function xn(e,t,n,r){let i=e.bMarks[t]+e.tShift[t],a=e.eMarks[t];if(e.sCount[t]-e.blkIndent>=4||i+3>a)return!1;let o=e.src.charCodeAt(i);if(o!==126&&o!==96)return!1;let s=i;i=e.skipChars(i,o);let c=i-s;if(c<3)return!1;let l=e.src.slice(s,i),u=e.src.slice(i,a);if(o===96&&u.indexOf(String.fromCharCode(o))>=0)return!1;if(r)return!0;let d=t,f=!1;for(;d++,!(d>=n||(i=s=e.bMarks[d]+e.tShift[d],a=e.eMarks[d],i<a&&e.sCount[d]<e.blkIndent));)if(e.src.charCodeAt(i)===o&&!(e.sCount[d]-e.blkIndent>=4)&&(i=e.skipChars(i,o),!(i-s<c)&&(i=e.skipSpaces(i),!(i<a)))){f=!0;break}c=e.sCount[t],e.line=d+ +!!f;let p=e.push(`fence`,`code`,0);return p.info=u,p.content=e.getLines(t+1,d,c,!0),p.markup=l,p.map=[t,e.line],!0}function Sn(e,t,n,r){let i=e.bMarks[t]+e.tShift[t],a=e.eMarks[t],o=e.lineMax;if(e.sCount[t]-e.blkIndent>=4||e.src.charCodeAt(i)!==62)return!1;if(r)return!0;let s=[],c=[],l=[],u=[],d=e.md.block.ruler.getRules(`blockquote`),f=e.parentType;e.parentType=`blockquote`;let p=!1,m;for(m=t;m<n;m++){let t=e.sCount[m]<e.blkIndent;if(i=e.bMarks[m]+e.tShift[m],a=e.eMarks[m],i>=a)break;if(e.src.charCodeAt(i++)===62&&!t){let t=e.sCount[m]+1,n,r;e.src.charCodeAt(i)===32?(i++,t++,r=!1,n=!0):e.src.charCodeAt(i)===9?(n=!0,(e.bsCount[m]+t)%4==3?(i++,t++,r=!1):r=!0):n=!1;let o=t;for(s.push(e.bMarks[m]),e.bMarks[m]=i;i<a;){let t=e.src.charCodeAt(i);if(j(t))t===9?o+=4-(o+e.bsCount[m]+ +!!r)%4:o++;else break;i++}p=i>=a,c.push(e.bsCount[m]),e.bsCount[m]=e.sCount[m]+1+ +!!n,l.push(e.sCount[m]),e.sCount[m]=o-t,u.push(e.tShift[m]),e.tShift[m]=i-e.bMarks[m];continue}if(p)break;let r=!1;for(let t=0,i=d.length;t<i;t++)if(d[t](e,m,n,!0)){r=!0;break}if(r){e.lineMax=m,e.blkIndent!==0&&(s.push(e.bMarks[m]),c.push(e.bsCount[m]),u.push(e.tShift[m]),l.push(e.sCount[m]),e.sCount[m]-=e.blkIndent);break}s.push(e.bMarks[m]),c.push(e.bsCount[m]),u.push(e.tShift[m]),l.push(e.sCount[m]),e.sCount[m]=-1}let h=e.blkIndent;e.blkIndent=0;let g=e.push(`blockquote_open`,`blockquote`,1);g.markup=`>`;let _=[t,0];g.map=_,e.md.block.tokenize(e,t,m);let v=e.push(`blockquote_close`,`blockquote`,-1);v.markup=`>`,e.lineMax=o,e.parentType=f,_[1]=e.line;for(let n=0;n<u.length;n++)e.bMarks[n+t]=s[n],e.tShift[n+t]=u[n],e.sCount[n+t]=l[n],e.bsCount[n+t]=c[n];return e.blkIndent=h,!0}function Cn(e,t,n,r){let i=e.eMarks[t];if(e.sCount[t]-e.blkIndent>=4)return!1;let a=e.bMarks[t]+e.tShift[t],o=e.src.charCodeAt(a++);if(o!==42&&o!==45&&o!==95)return!1;let s=1;for(;a<i;){let t=e.src.charCodeAt(a++);if(t!==o&&!j(t))return!1;t===o&&s++}if(s<3)return!1;if(r)return!0;e.line=t+1;let c=e.push(`hr`,`hr`,0);return c.map=[t,e.line],c.markup=Array(s+1).join(String.fromCharCode(o)),!0}function wn(e,t){let n=e.eMarks[t],r=e.bMarks[t]+e.tShift[t],i=e.src.charCodeAt(r++);return i!==42&&i!==45&&i!==43||r<n&&!j(e.src.charCodeAt(r))?-1:r}function Tn(e,t){let n=e.bMarks[t]+e.tShift[t],r=e.eMarks[t],i=n;if(i+1>=r)return-1;let a=e.src.charCodeAt(i++);if(a<48||a>57)return-1;for(;;){if(i>=r)return-1;if(a=e.src.charCodeAt(i++),a>=48&&a<=57){if(i-n>=10)return-1;continue}if(a===41||a===46)break;return-1}return i<r&&(a=e.src.charCodeAt(i),!j(a))?-1:i}function En(e,t){let n=e.level+2;for(let r=t+2,i=e.tokens.length-2;r<i;r++)e.tokens[r].level===n&&e.tokens[r].type===`paragraph_open`&&(e.tokens[r+2].hidden=!0,e.tokens[r].hidden=!0,r+=2)}function Dn(e,t,n,r){let i,a,o,s,c=t,l=!0;if(e.sCount[c]-e.blkIndent>=4||e.listIndent>=0&&e.sCount[c]-e.listIndent>=4&&e.sCount[c]<e.blkIndent)return!1;let u=!1;r&&e.parentType===`paragraph`&&e.sCount[c]>=e.blkIndent&&(u=!0);let d,f,p;if((p=Tn(e,c))>=0){if(d=!0,o=e.bMarks[c]+e.tShift[c],f=Number(e.src.slice(o,p-1)),u&&f!==1)return!1}else if((p=wn(e,c))>=0)d=!1;else return!1;if(u&&e.skipSpaces(p)>=e.eMarks[c])return!1;if(r)return!0;let m=e.src.charCodeAt(p-1),h=e.tokens.length;d?(s=e.push(`ordered_list_open`,`ol`,1),f!==1&&(s.attrs=[[`start`,f]])):s=e.push(`bullet_list_open`,`ul`,1);let g=[c,0];s.map=g,s.markup=String.fromCharCode(m);let _=!1,v=e.md.block.ruler.getRules(`list`),y=e.parentType;for(e.parentType=`list`;c<n;){a=p,i=e.eMarks[c];let t=e.sCount[c]+p-(e.bMarks[c]+e.tShift[c]),r=t;for(;a<i;){let t=e.src.charCodeAt(a);if(t===9)r+=4-(r+e.bsCount[c])%4;else if(t===32)r++;else break;a++}let u=a,f;f=u>=i?1:r-t,f>4&&(f=1);let h=t+f;s=e.push(`list_item_open`,`li`,1),s.markup=String.fromCharCode(m);let g=[c,0];s.map=g,d&&(s.info=e.src.slice(o,p-1));let y=e.tight,ee=e.tShift[c],te=e.sCount[c],ne=e.listIndent;if(e.listIndent=e.blkIndent,e.blkIndent=h,e.tight=!0,e.tShift[c]=u-e.bMarks[c],e.sCount[c]=r,u>=i&&e.isEmpty(c+1)?e.line=Math.min(e.line+2,n):e.md.block.tokenize(e,c,n,!0),(!e.tight||_)&&(l=!1),_=e.line-c>1&&e.isEmpty(e.line-1),e.blkIndent=e.listIndent,e.listIndent=ne,e.tShift[c]=ee,e.sCount[c]=te,e.tight=y,s=e.push(`list_item_close`,`li`,-1),s.markup=String.fromCharCode(m),c=e.line,g[1]=c,c>=n||e.sCount[c]<e.blkIndent||e.sCount[c]-e.blkIndent>=4)break;let re=!1;for(let t=0,r=v.length;t<r;t++)if(v[t](e,c,n,!0)){re=!0;break}if(re)break;if(d){if(p=Tn(e,c),p<0)break;o=e.bMarks[c]+e.tShift[c]}else if(p=wn(e,c),p<0)break;if(m!==e.src.charCodeAt(p-1))break}return s=d?e.push(`ordered_list_close`,`ol`,-1):e.push(`bullet_list_close`,`ul`,-1),s.markup=String.fromCharCode(m),g[1]=c,e.line=c,e.parentType=y,l&&En(e,h),!0}function On(e,t,n,r){let i=e.bMarks[t]+e.tShift[t],a=e.eMarks[t],o=t+1;if(e.sCount[t]-e.blkIndent>=4||e.src.charCodeAt(i)!==91)return!1;function s(t){let n=e.lineMax;if(t>=n||e.isEmpty(t))return null;let r=!1;if(e.sCount[t]-e.blkIndent>3&&(r=!0),e.sCount[t]<0&&(r=!0),!r){let r=e.md.block.ruler.getRules(`reference`),i=e.parentType;e.parentType=`reference`;let a=!1;for(let i=0,o=r.length;i<o;i++)if(r[i](e,t,n,!0)){a=!0;break}if(e.parentType=i,a)return null}let i=e.bMarks[t]+e.tShift[t],a=e.eMarks[t];return e.src.slice(i,a+1)}let c=e.src.slice(i,a+1);a=c.length;let l=-1;for(i=1;i<a;i++){let e=c.charCodeAt(i);if(e===91)return!1;if(e===93){l=i;break}if(e===10){let e=s(o);e!==null&&(c+=e,a=c.length,o++)}else if(e===92&&(i++,i<a&&c.charCodeAt(i)===10)){let e=s(o);e!==null&&(c+=e,a=c.length,o++)}}if(l<0||c.charCodeAt(l+1)!==58)return!1;for(i=l+2;i<a;i++){let e=c.charCodeAt(i);if(e===10){let e=s(o);e!==null&&(c+=e,a=c.length,o++)}else if(!j(e))break}let u=e.md.helpers.parseLinkDestination(c,i,a);if(!u.ok)return!1;let d=e.md.normalizeLink(u.str);if(!e.md.validateLink(d))return!1;i=u.pos;let f=i,p=o,m=i;for(;i<a;i++){let e=c.charCodeAt(i);if(e===10){let e=s(o);e!==null&&(c+=e,a=c.length,o++)}else if(!j(e))break}let h=e.md.helpers.parseLinkTitle(c,i,a);for(;h.can_continue;){let t=s(o);if(t===null)break;c+=t,i=a,a=c.length,o++,h=e.md.helpers.parseLinkTitle(c,i,a,h)}let g;for(i<a&&m!==i&&h.ok?(g=h.str,i=h.pos):(g=``,i=f,o=p);i<a&&j(c.charCodeAt(i));)i++;if(i<a&&c.charCodeAt(i)!==10&&g)for(g=``,i=f,o=p;i<a&&j(c.charCodeAt(i));)i++;if(i<a&&c.charCodeAt(i)!==10)return!1;let _=Rt(c.slice(1,l));return _?r?!0:(e.env.references===void 0&&(e.env.references={}),e.env.references[_]===void 0&&(e.env.references[_]={title:g,href:d}),e.line=o,!0):!1}var kn=`address.article.aside.base.basefont.blockquote.body.caption.center.col.colgroup.dd.details.dialog.dir.div.dl.dt.fieldset.figcaption.figure.footer.form.frame.frameset.h1.h2.h3.h4.h5.h6.head.header.hr.html.iframe.legend.li.link.main.menu.menuitem.nav.noframes.ol.optgroup.option.p.param.search.section.summary.table.tbody.td.tfoot.th.thead.title.tr.track.ul`.split(`.`),An=`<[A-Za-z][A-Za-z0-9\\-]*(?:\\s+[a-zA-Z_:][a-zA-Z0-9:._-]*(?:\\s*=\\s*(?:[^"'=<>\`\\x00-\\x20]+|'[^']*'|"[^"]*"))?)*\\s*\\/?>`,jn=`<\\/[A-Za-z][A-Za-z0-9\\-]*\\s*>`,Mn=RegExp(`^(?:`+An+`|`+jn+`|<!---?>|<!--(?:[^-]|-[^-]|--[^>])*-->|<[?][\\s\\S]*?[?]>|<![A-Za-z][^>]*>|<!\\[CDATA\\[[\\s\\S]*?\\]\\]>)`),Nn=RegExp(`^(?:`+An+`|`+jn+`)`),V=[[/^<(script|pre|style|textarea)(?=(\s|>|$))/i,/<\/(script|pre|style|textarea)>/i,!0],[/^<!--/,/-->/,!0],[/^<\?/,/\?>/,!0],[/^<![A-Z]/,/>/,!0],[/^<!\[CDATA\[/,/\]\]>/,!0],[RegExp(`^</?(`+kn.join(`|`)+`)(?=(\\s|/?>|$))`,`i`),/^$/,!0],[RegExp(Nn.source+`\\s*$`),/^$/,!1]];function Pn(e,t,n,r){let i=e.bMarks[t]+e.tShift[t],a=e.eMarks[t];if(e.sCount[t]-e.blkIndent>=4||!e.md.options.html||e.src.charCodeAt(i)!==60)return!1;let o=e.src.slice(i,a),s=0;for(;s<V.length&&!V[s][0].test(o);s++);if(s===V.length)return!1;if(r)return V[s][2];let c=t+1;if(!V[s][1].test(o)){for(;c<n&&!(e.sCount[c]<e.blkIndent);c++)if(i=e.bMarks[c]+e.tShift[c],a=e.eMarks[c],o=e.src.slice(i,a),V[s][1].test(o)){o.length!==0&&c++;break}}e.line=c;let l=e.push(`html_block`,``,0);return l.map=[t,c],l.content=e.getLines(t,c,e.blkIndent,!0),!0}function Fn(e,t,n,r){let i=e.bMarks[t]+e.tShift[t],a=e.eMarks[t];if(e.sCount[t]-e.blkIndent>=4)return!1;let o=e.src.charCodeAt(i);if(o!==35||i>=a)return!1;let s=1;for(o=e.src.charCodeAt(++i);o===35&&i<a&&s<=6;)s++,o=e.src.charCodeAt(++i);if(s>6||i<a&&!j(o))return!1;if(r)return!0;a=e.skipSpacesBack(a,i);let c=e.skipCharsBack(a,35,i);c>i&&j(e.src.charCodeAt(c-1))&&(a=c),e.line=t+1;let l=e.push(`heading_open`,`h`+String(s),1);l.markup=`########`.slice(0,s),l.map=[t,e.line];let u=e.push(`inline`,``,0);u.content=e.src.slice(i,a).trim(),u.map=[t,e.line],u.children=[];let d=e.push(`heading_close`,`h`+String(s),-1);return d.markup=`########`.slice(0,s),!0}function In(e,t,n){let r=e.md.block.ruler.getRules(`paragraph`);if(e.sCount[t]-e.blkIndent>=4)return!1;let i=e.parentType;e.parentType=`paragraph`;let a=0,o,s=t+1;for(;s<n&&!e.isEmpty(s);s++){if(e.sCount[s]-e.blkIndent>3)continue;if(e.sCount[s]>=e.blkIndent){let t=e.bMarks[s]+e.tShift[s],n=e.eMarks[s];if(t<n&&(o=e.src.charCodeAt(t),(o===45||o===61)&&(t=e.skipChars(t,o),t=e.skipSpaces(t),t>=n))){a=o===61?1:2;break}}if(e.sCount[s]<0)continue;let t=!1;for(let i=0,a=r.length;i<a;i++)if(r[i](e,s,n,!0)){t=!0;break}if(t)break}if(!a)return!1;let c=e.getLines(t,s,e.blkIndent,!1).trim();e.line=s+1;let l=e.push(`heading_open`,`h`+String(a),1);l.markup=String.fromCharCode(o),l.map=[t,e.line];let u=e.push(`inline`,``,0);u.content=c,u.map=[t,e.line-1],u.children=[];let d=e.push(`heading_close`,`h`+String(a),-1);return d.markup=String.fromCharCode(o),e.parentType=i,!0}function Ln(e,t,n){let r=e.md.block.ruler.getRules(`paragraph`),i=e.parentType,a=t+1;for(e.parentType=`paragraph`;a<n&&!e.isEmpty(a);a++){if(e.sCount[a]-e.blkIndent>3||e.sCount[a]<0)continue;let t=!1;for(let i=0,o=r.length;i<o;i++)if(r[i](e,a,n,!0)){t=!0;break}if(t)break}let o=e.getLines(t,a,e.blkIndent,!1).trim();e.line=a;let s=e.push(`paragraph_open`,`p`,1);s.map=[t,e.line];let c=e.push(`inline`,``,0);return c.content=o,c.map=[t,e.line],c.children=[],e.push(`paragraph_close`,`p`,-1),e.parentType=i,!0}var H=[[`table`,yn,[`paragraph`,`reference`]],[`code`,bn],[`fence`,xn,[`paragraph`,`reference`,`blockquote`,`list`]],[`blockquote`,Sn,[`paragraph`,`reference`,`blockquote`,`list`]],[`hr`,Cn,[`paragraph`,`reference`,`blockquote`,`list`]],[`list`,Dn,[`paragraph`,`reference`,`blockquote`]],[`reference`,On],[`html_block`,Pn,[`paragraph`,`reference`,`blockquote`]],[`heading`,Fn,[`paragraph`,`reference`,`blockquote`]],[`lheading`,In],[`paragraph`,Ln]];function U(){this.ruler=new L;for(let e=0;e<H.length;e++)this.ruler.push(H[e][0],H[e][1],{alt:(H[e][2]||[]).slice()})}U.prototype.tokenize=function(e,t,n){let r=this.ruler.getRules(``),i=r.length,a=e.md.options.maxNesting,o=t,s=!1;for(;o<n&&(e.line=o=e.skipEmptyLines(o),!(o>=n||e.sCount[o]<e.blkIndent));){if(e.level>=a){e.line=n;break}let t=e.line,c=!1;for(let a=0;a<i;a++)if(c=r[a](e,o,n,!1),c){if(t>=e.line)throw Error(`block rule didn't increment state.line`);break}if(!c)throw Error(`none of the block rules matched`);e.tight=!s,e.isEmpty(e.line-1)&&(s=!0),o=e.line,o<n&&e.isEmpty(o)&&(s=!0,o++,e.line=o)}},U.prototype.parse=function(e,t,n,r){if(!e)return;let i=new this.State(e,t,n,r);this.tokenize(i,i.line,i.lineMax)},U.prototype.State=B;function W(e,t,n,r){this.src=e,this.env=n,this.md=t,this.tokens=r,this.tokens_meta=Array(r.length),this.pos=0,this.posMax=this.src.length,this.level=0,this.pending=``,this.pendingLevel=0,this.cache={},this.delimiters=[],this._prev_delimiters=[],this.backticks={},this.backticksScanned=!1,this.linkLevel=0}W.prototype.pushPending=function(){let e=new R(`text`,``,0);return e.content=this.pending,e.level=this.pendingLevel,this.tokens.push(e),this.pending=``,e},W.prototype.push=function(e,t,n){this.pending&&this.pushPending();let r=new R(e,t,n),i=null;return n<0&&(this.level--,this.delimiters=this._prev_delimiters.pop()),r.level=this.level,n>0&&(this.level++,this._prev_delimiters.push(this.delimiters),this.delimiters=[],i={delimiters:this.delimiters}),this.pendingLevel=this.level,this.tokens.push(r),this.tokens_meta.push(i),r},W.prototype.scanDelims=function(e,t){let n=this.posMax,r=this.src.charCodeAt(e),i=e>0?this.src.charCodeAt(e-1):32,a=e;for(;a<n&&this.src.charCodeAt(a)===r;)a++;let o=a-e,s=a<n?this.src.charCodeAt(a):32,c=P(i)||N(String.fromCharCode(i)),l=P(s)||N(String.fromCharCode(s)),u=M(i),d=M(s),f=!d&&(!l||u||c),p=!u&&(!c||d||l);return{can_open:f&&(t||!p||c),can_close:p&&(t||!f||l),length:o}},W.prototype.Token=R;function Rn(e){switch(e){case 10:case 33:case 35:case 36:case 37:case 38:case 42:case 43:case 45:case 58:case 60:case 61:case 62:case 64:case 91:case 92:case 93:case 94:case 95:case 96:case 123:case 125:case 126:return!0;default:return!1}}function zn(e,t){let n=e.pos;for(;n<e.posMax&&!Rn(e.src.charCodeAt(n));)n++;return n!==e.pos&&(t||(e.pending+=e.src.slice(e.pos,n)),e.pos=n,!0)}var Bn=/(?:^|[^a-z0-9.+-])([a-z][a-z0-9.+-]*)$/i;function Vn(e,t){if(!e.md.options.linkify||e.linkLevel>0)return!1;let n=e.pos,r=e.posMax;if(n+3>r||e.src.charCodeAt(n)!==58||e.src.charCodeAt(n+1)!==47||e.src.charCodeAt(n+2)!==47)return!1;let i=e.pending.match(Bn);if(!i)return!1;let a=i[1],o=e.md.linkify.matchAtStart(e.src.slice(n-a.length));if(!o)return!1;let s=o.url;if(s.length<=a.length)return!1;s=s.replace(/\*+$/,``);let c=e.md.normalizeLink(s);if(!e.md.validateLink(c))return!1;if(!t){e.pending=e.pending.slice(0,-a.length);let t=e.push(`link_open`,`a`,1);t.attrs=[[`href`,c]],t.markup=`linkify`,t.info=`auto`;let n=e.push(`text`,``,0);n.content=e.md.normalizeLinkText(s);let r=e.push(`link_close`,`a`,-1);r.markup=`linkify`,r.info=`auto`}return e.pos+=s.length-a.length,!0}function Hn(e,t){let n=e.pos;if(e.src.charCodeAt(n)!==10)return!1;let r=e.pending.length-1,i=e.posMax;if(!t){if(r>=0&&e.pending.charCodeAt(r)===32){if(r>=1&&e.pending.charCodeAt(r-1)===32){let t=r-1;for(;t>=1&&e.pending.charCodeAt(t-1)===32;)t--;e.pending=e.pending.slice(0,t),e.push(`hardbreak`,`br`,0)}else e.pending=e.pending.slice(0,-1),e.push(`softbreak`,`br`,0)}else e.push(`softbreak`,`br`,0)}for(n++;n<i&&j(e.src.charCodeAt(n));)n++;return e.pos=n,!0}var Un=[];for(let e=0;e<256;e++)Un.push(0);`\\!"#$%&'()*+,./:;<=>?@[]^_\`{|}~-`.split(``).forEach(function(e){Un[e.charCodeAt(0)]=1});function Wn(e,t){let n=e.pos,r=e.posMax;if(e.src.charCodeAt(n)!==92||(n++,n>=r))return!1;let i=e.src.charCodeAt(n);if(i===10){for(t||e.push(`hardbreak`,`br`,0),n++;n<r&&(i=e.src.charCodeAt(n),j(i));)n++;return e.pos=n,!0}let a=e.src[n];if(i>=55296&&i<=56319&&n+1<r){let t=e.src.charCodeAt(n+1);t>=56320&&t<=57343&&(a+=e.src[n+1],n++)}let o=`\\`+a;if(!t){let t=e.push(`text_special`,``,0);t.content=i<256&&Un[i]!==0?a:o,t.markup=o,t.info=`escape`}return e.pos=n+1,!0}function Gn(e,t){let n=e.pos;if(e.src.charCodeAt(n)!==96)return!1;let r=n;n++;let i=e.posMax;for(;n<i&&e.src.charCodeAt(n)===96;)n++;let a=e.src.slice(r,n),o=a.length;if(e.backticksScanned&&(e.backticks[o]||0)<=r)return t||(e.pending+=a),e.pos+=o,!0;let s=n,c;for(;(c=e.src.indexOf("`",s))!==-1;){for(s=c+1;s<i&&e.src.charCodeAt(s)===96;)s++;let r=s-c;if(r===o){if(!t){let t=e.push(`code_inline`,`code`,0);t.markup=a,t.content=e.src.slice(n,c).replace(/\n/g,` `).replace(/^ (.+) $/,`$1`)}return e.pos=s,!0}e.backticks[r]=c}return e.backticksScanned=!0,t||(e.pending+=a),e.pos+=o,!0}function Kn(e,t){let n=e.pos,r=e.src.charCodeAt(n);if(t||r!==126)return!1;let i=e.scanDelims(e.pos,!0),a=i.length,o=String.fromCharCode(r);if(a<2)return!1;let s;a%2&&(s=e.push(`text`,``,0),s.content=o,a--);for(let t=0;t<a;t+=2)s=e.push(`text`,``,0),s.content=o+o,e.delimiters.push({marker:r,length:0,token:e.tokens.length-1,end:-1,open:i.can_open,close:i.can_close});return e.pos+=i.length,!0}function qn(e,t){let n,r=[],i=t.length;for(let a=0;a<i;a++){let i=t[a];if(i.marker!==126||i.end===-1)continue;let o=t[i.end];n=e.tokens[i.token],n.type=`s_open`,n.tag=`s`,n.nesting=1,n.markup=`~~`,n.content=``,n=e.tokens[o.token],n.type=`s_close`,n.tag=`s`,n.nesting=-1,n.markup=`~~`,n.content=``,e.tokens[o.token-1].type===`text`&&e.tokens[o.token-1].content===`~`&&r.push(o.token-1)}for(;r.length;){let t=r.pop(),i=t+1;for(;i<e.tokens.length&&e.tokens[i].type===`s_close`;)i++;i--,t!==i&&(n=e.tokens[i],e.tokens[i]=e.tokens[t],e.tokens[t]=n)}}function Jn(e){let t=e.tokens_meta,n=e.tokens_meta.length;qn(e,e.delimiters);for(let r=0;r<n;r++)t[r]&&t[r].delimiters&&qn(e,t[r].delimiters)}var Yn={tokenize:Kn,postProcess:Jn};function Xn(e,t){let n=e.pos,r=e.src.charCodeAt(n);if(t||r!==95&&r!==42)return!1;let i=e.scanDelims(e.pos,r===42);for(let t=0;t<i.length;t++){let t=e.push(`text`,``,0);t.content=String.fromCharCode(r),e.delimiters.push({marker:r,length:i.length,token:e.tokens.length-1,end:-1,open:i.can_open,close:i.can_close})}return e.pos+=i.length,!0}function Zn(e,t){let n=t.length;for(let r=n-1;r>=0;r--){let n=t[r];if(n.marker!==95&&n.marker!==42||n.end===-1)continue;let i=t[n.end],a=r>0&&t[r-1].end===n.end+1&&t[r-1].marker===n.marker&&t[r-1].token===n.token-1&&t[n.end+1].token===i.token+1,o=String.fromCharCode(n.marker),s=e.tokens[n.token];s.type=a?`strong_open`:`em_open`,s.tag=a?`strong`:`em`,s.nesting=1,s.markup=a?o+o:o,s.content=``;let c=e.tokens[i.token];c.type=a?`strong_close`:`em_close`,c.tag=a?`strong`:`em`,c.nesting=-1,c.markup=a?o+o:o,c.content=``,a&&(e.tokens[t[r-1].token].content=``,e.tokens[t[n.end+1].token].content=``,r--)}}function Qn(e){let t=e.tokens_meta,n=e.tokens_meta.length;Zn(e,e.delimiters);for(let r=0;r<n;r++)t[r]&&t[r].delimiters&&Zn(e,t[r].delimiters)}var $n={tokenize:Xn,postProcess:Qn};function er(e,t){let n,r,i,a,o=``,s=``,c=e.pos,l=!0;if(e.src.charCodeAt(e.pos)!==91)return!1;let u=e.pos,d=e.posMax,f=e.pos+1,p=e.md.helpers.parseLinkLabel(e,e.pos,!0);if(p<0)return!1;let m=p+1;if(m<d&&e.src.charCodeAt(m)===40){for(l=!1,m++;m<d&&(n=e.src.charCodeAt(m),!(!j(n)&&n!==10));m++);if(m>=d)return!1;if(c=m,i=e.md.helpers.parseLinkDestination(e.src,m,e.posMax),i.ok){for(o=e.md.normalizeLink(i.str),e.md.validateLink(o)?m=i.pos:o=``,c=m;m<d&&(n=e.src.charCodeAt(m),!(!j(n)&&n!==10));m++);if(i=e.md.helpers.parseLinkTitle(e.src,m,e.posMax),m<d&&c!==m&&i.ok)for(s=i.str,m=i.pos;m<d&&(n=e.src.charCodeAt(m),!(!j(n)&&n!==10));m++);}(m>=d||e.src.charCodeAt(m)!==41)&&(l=!0),m++}if(l){if(e.env.references===void 0)return!1;if(m<d&&e.src.charCodeAt(m)===91?(c=m+1,m=e.md.helpers.parseLinkLabel(e,m),m>=0?r=e.src.slice(c,m++):m=p+1):m=p+1,r||=e.src.slice(f,p),a=e.env.references[Rt(r)],!a)return e.pos=u,!1;o=a.href,s=a.title}if(!t){e.pos=f,e.posMax=p;let t=e.push(`link_open`,`a`,1),n=[[`href`,o]];t.attrs=n,s&&n.push([`title`,s]),e.linkLevel++,e.md.inline.tokenize(e),e.linkLevel--,e.push(`link_close`,`a`,-1)}return e.pos=m,e.posMax=d,!0}function tr(e,t){let n,r,i,a,o,s,c,l,u=``,d=e.pos,f=e.posMax;if(e.src.charCodeAt(e.pos)!==33||e.src.charCodeAt(e.pos+1)!==91)return!1;let p=e.pos+2,m=e.md.helpers.parseLinkLabel(e,e.pos+1,!1);if(m<0)return!1;if(a=m+1,a<f&&e.src.charCodeAt(a)===40){for(a++;a<f&&(n=e.src.charCodeAt(a),!(!j(n)&&n!==10));a++);if(a>=f)return!1;for(l=a,s=e.md.helpers.parseLinkDestination(e.src,a,e.posMax),s.ok&&(u=e.md.normalizeLink(s.str),e.md.validateLink(u)?a=s.pos:u=``),l=a;a<f&&(n=e.src.charCodeAt(a),!(!j(n)&&n!==10));a++);if(s=e.md.helpers.parseLinkTitle(e.src,a,e.posMax),a<f&&l!==a&&s.ok)for(c=s.str,a=s.pos;a<f&&(n=e.src.charCodeAt(a),!(!j(n)&&n!==10));a++);else c=``;if(a>=f||e.src.charCodeAt(a)!==41)return e.pos=d,!1;a++}else{if(e.env.references===void 0)return!1;if(a<f&&e.src.charCodeAt(a)===91?(l=a+1,a=e.md.helpers.parseLinkLabel(e,a),a>=0?i=e.src.slice(l,a++):a=m+1):a=m+1,i||=e.src.slice(p,m),o=e.env.references[Rt(i)],!o)return e.pos=d,!1;u=o.href,c=o.title}if(!t){r=e.src.slice(p,m);let t=[];e.md.inline.parse(r,e.md,e.env,t);let n=e.push(`image`,`img`,0),i=[[`src`,u],[`alt`,``]];n.attrs=i,n.children=t,n.content=r,c&&i.push([`title`,c])}return e.pos=a,e.posMax=f,!0}var nr=/^([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)$/,rr=/^([a-zA-Z][a-zA-Z0-9+.-]{1,31}):([^<>\x00-\x20]*)$/;function ir(e,t){let n=e.pos;if(e.src.charCodeAt(n)!==60)return!1;let r=e.pos,i=e.posMax;for(;;){if(++n>=i)return!1;let t=e.src.charCodeAt(n);if(t===60)return!1;if(t===62)break}let a=e.src.slice(r+1,n);if(rr.test(a)){let n=e.md.normalizeLink(a);if(!e.md.validateLink(n))return!1;if(!t){let t=e.push(`link_open`,`a`,1);t.attrs=[[`href`,n]],t.markup=`autolink`,t.info=`auto`;let r=e.push(`text`,``,0);r.content=e.md.normalizeLinkText(a);let i=e.push(`link_close`,`a`,-1);i.markup=`autolink`,i.info=`auto`}return e.pos+=a.length+2,!0}if(nr.test(a)){let n=e.md.normalizeLink(`mailto:`+a);if(!e.md.validateLink(n))return!1;if(!t){let t=e.push(`link_open`,`a`,1);t.attrs=[[`href`,n]],t.markup=`autolink`,t.info=`auto`;let r=e.push(`text`,``,0);r.content=e.md.normalizeLinkText(a);let i=e.push(`link_close`,`a`,-1);i.markup=`autolink`,i.info=`auto`}return e.pos+=a.length+2,!0}return!1}function ar(e){return/^<a[>\s]/i.test(e)}function or(e){return/^<\/a\s*>/i.test(e)}function sr(e){let t=e|32;return t>=97&&t<=122}function cr(e,t){if(!e.md.options.html)return!1;let n=e.posMax,r=e.pos;if(e.src.charCodeAt(r)!==60||r+2>=n)return!1;let i=e.src.charCodeAt(r+1);if(i!==33&&i!==63&&i!==47&&!sr(i))return!1;let a=e.src.slice(r).match(Mn);if(!a)return!1;if(!t){let t=e.push(`html_inline`,``,0);t.content=a[0],ar(t.content)&&e.linkLevel++,or(t.content)&&e.linkLevel--}return e.pos+=a[0].length,!0}var lr=/^&#((?:x[a-f0-9]{1,6}|[0-9]{1,7}));/i,ur=/^&([a-z][a-z0-9]{1,31});/i;function dr(e,t){let n=e.pos,r=e.posMax;if(e.src.charCodeAt(n)!==38||n+1>=r)return!1;if(e.src.charCodeAt(n+1)===35){let r=e.src.slice(n).match(lr);if(r){if(!t){let t=r[1][0].toLowerCase()===`x`?parseInt(r[1].slice(1),16):parseInt(r[1],10),n=e.push(`text_special`,``,0);n.content=Tt(t)?Et(t):Et(65533),n.markup=r[0],n.info=`entity`}return e.pos+=r[0].length,!0}}else{let r=e.src.slice(n).match(ur);if(r){let n=vt(r[0]);if(n!==r[0]){if(!t){let t=e.push(`text_special`,``,0);t.content=n,t.markup=r[0],t.info=`entity`}return e.pos+=r[0].length,!0}}}return!1}function fr(e){let t={},n=e.length;if(!n)return;let r=0,i=-2,a=[];for(let o=0;o<n;o++){let n=e[o];if(a.push(0),(e[r].marker!==n.marker||i!==n.token-1)&&(r=o),i=n.token,n.length=n.length||0,!n.close)continue;t.hasOwnProperty(n.marker)||(t[n.marker]=[-1,-1,-1,-1,-1,-1]);let s=t[n.marker][(n.open?3:0)+n.length%3],c=r-a[r]-1,l=c;for(;c>s;c-=a[c]+1){let t=e[c];if(t.marker===n.marker&&t.open&&t.end<0){let r=!1;if((t.close||n.open)&&(t.length+n.length)%3==0&&(t.length%3!=0||n.length%3!=0)&&(r=!0),!r){let r=c>0&&!e[c-1].open?a[c-1]+1:0;a[o]=o-c+r,a[c]=r,n.open=!1,t.end=o,t.close=!1,l=-1,i=-2;break}}}l!==-1&&(t[n.marker][(n.open?3:0)+(n.length||0)%3]=l)}}function pr(e){let t=e.tokens_meta,n=e.tokens_meta.length;fr(e.delimiters);for(let e=0;e<n;e++)t[e]&&t[e].delimiters&&fr(t[e].delimiters)}function mr(e){let t,n,r=0,i=e.tokens,a=e.tokens.length;for(t=n=0;t<a;t++)i[t].nesting<0&&r--,i[t].level=r,i[t].nesting>0&&r++,i[t].type===`text`&&t+1<a&&i[t+1].type===`text`?i[t+1].content=i[t].content+i[t+1].content:(t!==n&&(i[n]=i[t]),n++);t!==n&&(i.length=n)}var hr=[[`text`,zn],[`linkify`,Vn],[`newline`,Hn],[`escape`,Wn],[`backticks`,Gn],[`strikethrough`,Yn.tokenize],[`emphasis`,$n.tokenize],[`link`,er],[`image`,tr],[`autolink`,ir],[`html_inline`,cr],[`entity`,dr]],gr=[[`balance_pairs`,pr],[`strikethrough`,Yn.postProcess],[`emphasis`,$n.postProcess],[`fragments_join`,mr]];function G(){this.ruler=new L;for(let e=0;e<hr.length;e++)this.ruler.push(hr[e][0],hr[e][1]);this.ruler2=new L;for(let e=0;e<gr.length;e++)this.ruler2.push(gr[e][0],gr[e][1])}G.prototype.skipToken=function(e){let t=e.pos,n=this.ruler.getRules(``),r=n.length,i=e.md.options.maxNesting,a=e.cache;if(a[t]!==void 0){e.pos=a[t];return}let o=!1;if(e.level<i){for(let i=0;i<r;i++)if(e.level++,o=n[i](e,!0),e.level--,o){if(t>=e.pos)throw Error(`inline rule didn't increment state.pos`);break}}else e.pos=e.posMax;o||e.pos++,a[t]=e.pos},G.prototype.tokenize=function(e){let t=this.ruler.getRules(``),n=t.length,r=e.posMax,i=e.md.options.maxNesting;for(;e.pos<r;){let a=e.pos,o=!1;if(e.level<i){for(let r=0;r<n;r++)if(o=t[r](e,!1),o){if(a>=e.pos)throw Error(`inline rule didn't increment state.pos`);break}}if(o){if(e.pos>=r)break;continue}e.pending+=e.src[e.pos++]}e.pending&&e.pushPending()},G.prototype.parse=function(e,t,n,r){let i=new this.State(e,t,n,r);this.tokenize(i);let a=this.ruler2.getRules(``),o=a.length;for(let e=0;e<o;e++)a[e](i)},G.prototype.State=W;function _r(e){let t={};e||={},t.src_Any=Ze.source,t.src_Cc=Qe.source,t.src_Z=nt.source,t.src_P=et.source,t.src_ZPCc=[t.src_Z,t.src_P,t.src_Cc].join(`|`),t.src_ZCc=[t.src_Z,t.src_Cc].join(`|`);let n=`[><｜]`;return t.src_pseudo_letter=`(?:(?!${n}|${t.src_ZPCc})${t.src_Any})`,t.src_ip4=`(?:(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)`,t.src_auth=`(?:(?:(?!${t.src_ZCc}|[@/\\[\\]()]).){1,50}@)?`,t.src_port=`(?::(?:6(?:[0-4]\\d{3}|5(?:[0-4]\\d{2}|5(?:[0-2]\\d|3[0-5])))|[1-5]?\\d{1,4}))?`,t.src_host_terminator=`(?=$|${n}|${t.src_ZPCc})(?!${e[`---`]?`-(?!--)|`:`-|`}_|:\\d|\\.-|\\.(?!$|${t.src_ZPCc}))`,t.src_path=`(?:[/?#](?:(?!${t.src_ZCc}|${n}|[()[\\]{}.,"'?!\\-;]).|\\[(?:(?!${t.src_ZCc}|\\]).)*\\]|\\((?:(?!${t.src_ZCc}|[)]).)*\\)|\\{(?:(?!${t.src_ZCc}|[}]).)*\\}|\\"(?:(?!${t.src_ZCc}|["]).)+\\"|\\'(?:(?!${t.src_ZCc}|[']).)+\\'|\\'(?=${t.src_pseudo_letter}|[-])|\\.{2,}[a-zA-Z0-9%/&]|\\.(?!${t.src_ZCc}|[.]|$)|`+(e[`---`]?`\\-(?!--(?:[^-]|$))(?:-*)|`:`\\-+|`)+`,(?!${t.src_ZCc}|$)|;(?!${t.src_ZCc}|$)|\\!+(?!${t.src_ZCc}|[!]|$)|\\?(?!${t.src_ZCc}|[?]|$))+|\\/)?`,t.src_email_name=`[\\-;:&=\\+\\$,\\.a-zA-Z0-9_][\\-;:&=\\+\\$,\\"\\.a-zA-Z0-9_]{0,63}`,t.src_xn=`xn--[a-z0-9\\-]{1,59}`,t.src_domain_root=`(?:`+t.src_xn+`|${t.src_pseudo_letter}{1,63})`,t.src_domain=`(?:`+t.src_xn+`|(?:${t.src_pseudo_letter})|(?:${t.src_pseudo_letter}(?:-|${t.src_pseudo_letter}){0,61}${t.src_pseudo_letter}))`,t.src_host=`(?:(?:(?:(?:${t.src_domain})\\.)*${t.src_domain}))`,t.tpl_host_fuzzy=`(?:`+t.src_ip4+`|(?:(?:(?:${t.src_domain})\\.)+(?:%TLDS%)))`,t.tpl_host_no_ip_fuzzy=`(?:(?:(?:${t.src_domain})\\.)+(?:%TLDS%))`,t.src_host_strict=t.src_host+t.src_host_terminator,t.tpl_host_fuzzy_strict=t.tpl_host_fuzzy+t.src_host_terminator,t.src_host_port_strict=t.src_host+t.src_port+t.src_host_terminator,t.tpl_host_port_fuzzy_strict=t.tpl_host_fuzzy+t.src_port+t.src_host_terminator,t.tpl_host_port_no_ip_fuzzy_strict=t.tpl_host_no_ip_fuzzy+t.src_port+t.src_host_terminator,t.tpl_host_fuzzy_test=`localhost|www\\.|\\.\\d{1,3}\\.|(?:\\.(?:%TLDS%)(?:${t.src_ZPCc}|>|$))`,t.tpl_email_fuzzy=`(^|${n}|"|\\(|${t.src_ZCc})(${t.src_email_name}@${t.tpl_host_fuzzy_strict})`,t.tpl_link_fuzzy=`(^|(?![.:/\\-_@])(?:[$+<=>^\`|\uff5c]|${t.src_ZPCc}))((?![$+<=>^\`|\uff5c])${t.tpl_host_port_fuzzy_strict}${t.src_path})`,t.tpl_link_no_ip_fuzzy=`(^|(?![.:/\\-_@])(?:[$+<=>^\`|\uff5c]|${t.src_ZPCc}))((?![$+<=>^\`|\uff5c])${t.tpl_host_port_no_ip_fuzzy_strict}${t.src_path})`,t}function vr(e){return Array.prototype.slice.call(arguments,1).forEach(function(t){t&&Object.keys(t).forEach(function(n){e[n]=t[n]})}),e}function K(e){return Object.prototype.toString.call(e)}function yr(e){return K(e)===`[object String]`}function br(e){return K(e)===`[object Object]`}function xr(e){return K(e)===`[object RegExp]`}function Sr(e){return K(e)===`[object Function]`}function Cr(e){return e.replace(/[.?*+^$[\]\\(){}|-]/g,`\\$&`)}var wr={fuzzyLink:!0,fuzzyEmail:!0,fuzzyIP:!1};function Tr(e){return Object.keys(e||{}).reduce(function(e,t){return e||wr.hasOwnProperty(t)},!1)}var Er={"http:":{validate:function(e,t,n){let r=e.slice(t);return n.re.http||(n.re.http=RegExp(`^\\/\\/${n.re.src_auth}${n.re.src_host_port_strict}${n.re.src_path}`,`i`)),n.re.http.test(r)?r.match(n.re.http)[0].length:0}},"https:":`http:`,"ftp:":`http:`,"//":{validate:function(e,t,n){let r=e.slice(t);return n.re.no_http||(n.re.no_http=RegExp(`^`+n.re.src_auth+`(?:localhost|(?:(?:${n.re.src_domain})\\.)+${n.re.src_domain_root})`+n.re.src_port+n.re.src_host_terminator+n.re.src_path,`i`)),n.re.no_http.test(r)?t>=3&&e[t-3]===`:`||t>=3&&e[t-3]===`/`?0:r.match(n.re.no_http)[0].length:0}},"mailto:":{validate:function(e,t,n){let r=e.slice(t);return n.re.mailto||(n.re.mailto=RegExp(`^${n.re.src_email_name}@${n.re.src_host_strict}`,`i`)),n.re.mailto.test(r)?r.match(n.re.mailto)[0].length:0}}},Dr=`a[cdefgilmnoqrstuwxz]|b[abdefghijmnorstvwyz]|c[acdfghiklmnoruvwxyz]|d[ejkmoz]|e[cegrstu]|f[ijkmor]|g[abdefghilmnpqrstuwy]|h[kmnrtu]|i[delmnoqrst]|j[emop]|k[eghimnprwyz]|l[abcikrstuvy]|m[acdeghklmnopqrstuvwxyz]|n[acefgilopruz]|om|p[aefghklmnrstwy]|qa|r[eosuw]|s[abcdeghijklmnortuvxyz]|t[cdfghjklmnortvwz]|u[agksyz]|v[aceginu]|w[fs]|y[et]|z[amw]`,Or=`biz|com|edu|gov|net|org|pro|web|xxx|aero|asia|coop|info|museum|name|shop|рф`.split(`|`);function kr(e){return function(t,n){let r=t.slice(n);return e.test(r)?r.match(e)[0].length:0}}function Ar(){return function(e,t){t.normalize(e)}}function q(e){let t=e.re=_r(e.__opts__),n=e.__tlds__.slice();e.onCompile(),e.__tlds_replaced__||n.push(Dr),n.push(t.src_xn),t.src_tlds=n.join(`|`);function r(e){return e.replace(`%TLDS%`,t.src_tlds)}t.email_fuzzy=RegExp(r(t.tpl_email_fuzzy),`i`),t.email_fuzzy_global=RegExp(r(t.tpl_email_fuzzy),`ig`),t.link_fuzzy=RegExp(r(t.tpl_link_fuzzy),`i`),t.link_fuzzy_global=RegExp(r(t.tpl_link_fuzzy),`ig`),t.link_no_ip_fuzzy=RegExp(r(t.tpl_link_no_ip_fuzzy),`i`),t.link_no_ip_fuzzy_global=RegExp(r(t.tpl_link_no_ip_fuzzy),`ig`),t.host_fuzzy_test=RegExp(r(t.tpl_host_fuzzy_test),`i`);let i=[];e.__compiled__={};function a(e,t){throw Error(`(LinkifyIt) Invalid schema "${e}": ${t}`)}Object.keys(e.__schemas__).forEach(function(t){let n=e.__schemas__[t];if(n===null)return;let r={validate:null,link:null};if(e.__compiled__[t]=r,br(n)){xr(n.validate)?r.validate=kr(n.validate):Sr(n.validate)?r.validate=n.validate:a(t,n),Sr(n.normalize)?r.normalize=n.normalize:n.normalize?a(t,n):r.normalize=Ar();return}if(yr(n)){i.push(t);return}a(t,n)}),i.forEach(function(t){e.__compiled__[e.__schemas__[t]]&&(e.__compiled__[t].validate=e.__compiled__[e.__schemas__[t]].validate,e.__compiled__[t].normalize=e.__compiled__[e.__schemas__[t]].normalize)}),e.__compiled__[``]={validate:null,normalize:Ar()};let o=Object.keys(e.__compiled__).filter(function(t){return t.length>0&&e.__compiled__[t]}).map(Cr).join(`|`);e.re.schema_test=RegExp(`(^|(?!_)(?:[><\uff5c]|${t.src_ZPCc}))(${o})`,`i`),e.re.schema_search=RegExp(`(^|(?!_)(?:[><\uff5c]|${t.src_ZPCc}))(${o})`,`ig`),e.re.schema_at_start=RegExp(`^${e.re.schema_search.source}`,`i`),e.re.pretest=RegExp(`(${e.re.schema_test.source})|(${e.re.host_fuzzy_test.source})|@`,`i`)}function jr(e,t,n,r){let i=e.slice(n,r);this.schema=t.toLowerCase(),this.index=n,this.lastIndex=r,this.raw=i,this.text=i,this.url=i}function J(e,t){if(!(this instanceof J))return new J(e,t);t||Tr(e)&&(t=e,e={}),this.__opts__=vr({},wr,t),this.__schemas__=vr({},Er,e),this.__compiled__={},this.__tlds__=Or,this.__tlds_replaced__=!1,this.re={},q(this)}J.prototype.add=function(e,t){return this.__schemas__[e]=t,q(this),this},J.prototype.set=function(e){return this.__opts__=vr(this.__opts__,e),this},J.prototype.test=function(e){if(!e.length)return!1;let t,n;if(this.re.schema_test.test(e)){for(n=this.re.schema_search,n.lastIndex=0;(t=n.exec(e))!==null;)if(this.testSchemaAt(e,t[2],n.lastIndex))return!0}return!!(this.__opts__.fuzzyLink&&this.__compiled__[`http:`]&&e.search(this.re.host_fuzzy_test)>=0&&e.match(this.__opts__.fuzzyIP?this.re.link_fuzzy:this.re.link_no_ip_fuzzy)!==null||this.__opts__.fuzzyEmail&&this.__compiled__[`mailto:`]&&e.indexOf(`@`)>=0&&e.match(this.re.email_fuzzy)!==null)},J.prototype.pretest=function(e){return this.re.pretest.test(e)},J.prototype.testSchemaAt=function(e,t,n){return this.__compiled__[t.toLowerCase()]?this.__compiled__[t.toLowerCase()].validate(e,n,this):0},J.prototype.match=function(e){let t=[],n=[],r=[],i=[],a,o,s;function c(e,t){return e?t?e.index===t.index?e.lastIndex>=t.lastIndex?e:t:e.index<t.index?e:t:e:t}if(!e.length)return null;if(this.re.schema_test.test(e))for(s=this.re.schema_search,s.lastIndex=0;(a=s.exec(e))!==null;)o=this.testSchemaAt(e,a[2],s.lastIndex),o&&n.push({schema:a[2],index:a.index+a[1].length,lastIndex:a.index+a[0].length+o});if(this.__opts__.fuzzyLink&&this.__compiled__[`http:`])for(s=this.__opts__.fuzzyIP?this.re.link_fuzzy_global:this.re.link_no_ip_fuzzy_global,s.lastIndex=0;(a=s.exec(e))!==null;)r.push({schema:``,index:a.index+a[1].length,lastIndex:a.index+a[0].length});if(this.__opts__.fuzzyEmail&&this.__compiled__[`mailto:`])for(s=this.re.email_fuzzy_global,s.lastIndex=0;(a=s.exec(e))!==null;)i.push({schema:`mailto:`,index:a.index+a[1].length,lastIndex:a.index+a[0].length});let l=[0,0,0],u=0;for(;;){let a=[n[l[0]],i[l[1]],r[l[2]]],o=c(c(a[0],a[1]),a[2]);if(!o)break;if(o===a[0]?l[0]++:o===a[1]?l[1]++:l[2]++,o.index<u)continue;let s=new jr(e,o.schema,o.index,o.lastIndex);this.__compiled__[s.schema].normalize(s,this),t.push(s),u=o.lastIndex}return t.length?t:null},J.prototype.matchAtStart=function(e){if(!e.length)return null;let t=this.re.schema_at_start.exec(e);if(!t)return null;let n=this.testSchemaAt(e,t[2],t[0].length);if(!n)return null;let r=new jr(e,t[2],t.index+t[1].length,t.index+t[0].length+n);return this.__compiled__[r.schema].normalize(r,this),r},J.prototype.tlds=function(e,t){return e=Array.isArray(e)?e:[e],t?(this.__tlds__=this.__tlds__.concat(e).sort().filter(function(e,t,n){return e!==n[t-1]}).reverse(),q(this),this):(this.__tlds__=e.slice(),this.__tlds_replaced__=!0,q(this),this)},J.prototype.normalize=function(e){e.schema||(e.url=`http://${e.url}`),e.schema===`mailto:`&&!/^mailto:/i.test(e.url)&&(e.url=`mailto:${e.url}`)},J.prototype.onCompile=function(){};var Y=2147483647,X=36,Mr=1,Nr=26,Pr=38,Fr=700,Ir=72,Lr=128,Rr=`-`,zr=/^xn--/,Br=/[^\0-\x7F]/,Vr=/[\x2E\u3002\uFF0E\uFF61]/g,Hr={overflow:`Overflow: input needs wider integers to process`,"not-basic":`Illegal input >= 0x80 (not a basic code point)`,"invalid-input":`Invalid input`},Ur=35,Z=Math.floor,Wr=String.fromCharCode;function Q(e){throw RangeError(Hr[e])}function Gr(e,t){let n=[],r=e.length;for(;r--;)n[r]=t(e[r]);return n}function Kr(e,t){let n=e.split(`@`),r=``;n.length>1&&(r=n[0]+`@`,e=n[1]),e=e.replace(Vr,`.`);let i=Gr(e.split(`.`),t).join(`.`);return r+i}function qr(e){let t=[],n=0,r=e.length;for(;n<r;){let i=e.charCodeAt(n++);if(i>=55296&&i<=56319&&n<r){let r=e.charCodeAt(n++);(r&64512)==56320?t.push(((i&1023)<<10)+(r&1023)+65536):(t.push(i),n--)}else t.push(i)}return t}var Jr=e=>String.fromCodePoint(...e),Yr=function(e){return e>=48&&e<58?26+(e-48):e>=65&&e<91?e-65:e>=97&&e<123?e-97:X},Xr=function(e,t){return e+22+75*(e<26)-((t!=0)<<5)},Zr=function(e,t,n){let r=0;for(e=n?Z(e/Fr):e>>1,e+=Z(e/t);e>455;r+=X)e=Z(e/Ur);return Z(r+36*e/(e+Pr))},Qr=function(e){let t=[],n=e.length,r=0,i=Lr,a=Ir,o=e.lastIndexOf(Rr);o<0&&(o=0);for(let n=0;n<o;++n)e.charCodeAt(n)>=128&&Q(`not-basic`),t.push(e.charCodeAt(n));for(let s=o>0?o+1:0;s<n;){let o=r;for(let t=1,i=X;;i+=X){s>=n&&Q(`invalid-input`);let o=Yr(e.charCodeAt(s++));o>=X&&Q(`invalid-input`),o>Z((Y-r)/t)&&Q(`overflow`),r+=o*t;let c=i<=a?Mr:i>=a+Nr?Nr:i-a;if(o<c)break;let l=X-c;t>Z(Y/l)&&Q(`overflow`),t*=l}let c=t.length+1;a=Zr(r-o,c,o==0),Z(r/c)>Y-i&&Q(`overflow`),i+=Z(r/c),r%=c,t.splice(r++,0,i)}return String.fromCodePoint(...t)},$r=function(e){let t=[];e=qr(e);let n=e.length,r=Lr,i=0,a=Ir;for(let n of e)n<128&&t.push(Wr(n));let o=t.length,s=o;for(o&&t.push(Rr);s<n;){let n=Y;for(let t of e)t>=r&&t<n&&(n=t);let c=s+1;n-r>Z((Y-i)/c)&&Q(`overflow`),i+=(n-r)*c,r=n;for(let n of e)if(n<r&&++i>Y&&Q(`overflow`),n===r){let e=i;for(let n=X;;n+=X){let r=n<=a?Mr:n>=a+Nr?Nr:n-a;if(e<r)break;let i=e-r,o=X-r;t.push(Wr(Xr(r+i%o,0))),e=Z(i/o)}t.push(Wr(Xr(e,0))),a=Zr(i,c,s===o),i=0,++s}++i,++r}return t.join(``)},ei={version:`2.3.1`,ucs2:{decode:qr,encode:Jr},decode:Qr,encode:$r,toASCII:function(e){return Kr(e,function(e){return Br.test(e)?`xn--`+$r(e):e})},toUnicode:function(e){return Kr(e,function(e){return zr.test(e)?Qr(e.slice(4).toLowerCase()):e})}},ti={default:{options:{html:!1,xhtmlOut:!1,breaks:!1,langPrefix:`language-`,linkify:!1,typographer:!1,quotes:`“”‘’`,highlight:null,maxNesting:100},components:{core:{},block:{},inline:{}}},zero:{options:{html:!1,xhtmlOut:!1,breaks:!1,langPrefix:`language-`,linkify:!1,typographer:!1,quotes:`“”‘’`,highlight:null,maxNesting:20},components:{core:{rules:[`normalize`,`block`,`inline`,`text_join`]},block:{rules:[`paragraph`]},inline:{rules:[`text`],rules2:[`balance_pairs`,`fragments_join`]}}},commonmark:{options:{html:!0,xhtmlOut:!0,breaks:!1,langPrefix:`language-`,linkify:!1,typographer:!1,quotes:`“”‘’`,highlight:null,maxNesting:20},components:{core:{rules:[`normalize`,`block`,`inline`,`text_join`]},block:{rules:[`blockquote`,`code`,`fence`,`heading`,`hr`,`html_block`,`lheading`,`list`,`reference`,`paragraph`]},inline:{rules:[`autolink`,`backticks`,`emphasis`,`entity`,`escape`,`html_inline`,`image`,`link`,`newline`,`text`],rules2:[`balance_pairs`,`emphasis`,`fragments_join`]}}}},ni=/^(vbscript|javascript|file|data):/,ri=/^data:image\/(gif|png|jpeg|webp);/;function ii(e){let t=e.trim().toLowerCase();return!ni.test(t)||ri.test(t)}var ai=[`http:`,`https:`,`mailto:`];function oi(e){let t=Ye(e,!0);if(t.hostname&&(!t.protocol||ai.indexOf(t.protocol)>=0))try{t.hostname=ei.toASCII(t.hostname)}catch{}return S(Re(t))}function si(e){let t=Ye(e,!0);if(t.hostname&&(!t.protocol||ai.indexOf(t.protocol)>=0))try{t.hostname=ei.toUnicode(t.hostname)}catch{}return x(Re(t),x.defaultChars+`%`)}function $(e,t){if(!(this instanceof $))return new $(e,t);t||xt(e)||(t=e||{},e=`default`),this.inline=new G,this.block=new U,this.core=new hn,this.renderer=new I,this.linkify=new J,this.validateLink=ii,this.normalizeLink=oi,this.normalizeLinkText=si,this.utils=yt,this.helpers=O({},Ut),this.options={},this.configure(e),t&&this.set(t)}$.prototype.set=function(e){return O(this.options,e),this},$.prototype.configure=function(e){let t=this;if(xt(e)){let t=e;if(e=ti[t],!e)throw Error('Wrong `markdown-it` preset "'+t+`", check name`)}if(!e)throw Error("Wrong `markdown-it` preset, can't be empty");return e.options&&t.set(e.options),e.components&&Object.keys(e.components).forEach(function(n){e.components[n].rules&&t[n].ruler.enableOnly(e.components[n].rules),e.components[n].rules2&&t[n].ruler2.enableOnly(e.components[n].rules2)}),this},$.prototype.enable=function(e,t){let n=[];Array.isArray(e)||(e=[e]),[`core`,`block`,`inline`].forEach(function(t){n=n.concat(this[t].ruler.enable(e,!0))},this),n=n.concat(this.inline.ruler2.enable(e,!0));let r=e.filter(function(e){return n.indexOf(e)<0});if(r.length&&!t)throw Error(`MarkdownIt. Failed to enable unknown rule(s): `+r);return this},$.prototype.disable=function(e,t){let n=[];Array.isArray(e)||(e=[e]),[`core`,`block`,`inline`].forEach(function(t){n=n.concat(this[t].ruler.disable(e,!0))},this),n=n.concat(this.inline.ruler2.disable(e,!0));let r=e.filter(function(e){return n.indexOf(e)<0});if(r.length&&!t)throw Error(`MarkdownIt. Failed to disable unknown rule(s): `+r);return this},$.prototype.use=function(e){let t=[this].concat(Array.prototype.slice.call(arguments,1));return e.apply(e,t),this},$.prototype.parse=function(e,t){if(typeof e!=`string`)throw Error(`Input data should be a String`);let n=new this.core.State(e,this,t);return this.core.process(n),n.tokens},$.prototype.render=function(e,t){return t||={},this.renderer.render(this.parse(e,t),this.options,t)},$.prototype.parseInline=function(e,t){let n=new this.core.State(e,this,t);return n.inlineMode=!0,this.core.process(n),n.tokens},$.prototype.renderInline=function(e,t){return t||={},this.renderer.render(this.parseInline(e,t),this.options,t)};function ci(e){return e.toLowerCase().replace(/[`*_]/g,``).replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||`section`}function li(e,t){let n=e.split(`/`).slice(0,-1);for(let e of t.split(`/`))if(e!==``&&e!==`.`){if(e===`..`){if(n.length===0)return;n.pop()}else n.push(e)}return n.join(`/`)}function ui(e){return e.replace(/\.md$/,``).replace(/(^|\/)index$/,``)}function di(e,t){if(e.type!==`fence`&&e.type!==`code_block`&&e.nesting>=0){let n=t[e.tag];n&&e.attrJoin(`class`,n)}for(let n of e.children??[])di(n,t)}function fi(e,t){let n=t.baseURL??`/`,r=t.routeFor??((e,t)=>e.endsWith(`.md`)?`${n}docs${ui(e)===``?``:`/${ui(e)}`}${t}`:void 0),i=new $({html:!1,linkify:!0,breaks:!1}),a=[],o=new Set;i.renderer.rules.heading_open=(e,t,n,r,i)=>{let s=e[t],c=Number(s.tag.slice(1)),l=e[t+1]?.content??``,u=ci(l),d=u;for(let e=2;o.has(d);e++)d=`${u}-${e}`;return o.add(d),s.attrSet(`id`,d),(c===2||c===3)&&a.push({id:d,text:l,level:c}),i.renderToken(e,t,n)},i.renderer.rules.link_open=(e,n,i,a,o)=>{let s=e[n],c=s.attrGet(`href`)??``;if(!/^(https?:|mailto:|#)/.test(c)){let e=c.indexOf(`#`),n=e>=0?c.slice(e):``,i=e>=0?c.slice(0,e):c;if(i!==``){let e=li(t.docPath,i),a=e===void 0?void 0:r(e,n);a===void 0?s.attrs=(s.attrs??[]).filter(([e])=>e!==`href`):s.attrSet(`href`,a)}}return o.renderToken(e,n,i)};let s=i.renderer.rules.image;if(i.renderer.rules.image=(e,n,r,i,a)=>{let o=e[n],c=o.attrGet(`src`)??``;if(!/^(https?:|data:|\/)/.test(c)){let e=li(t.docPath,c),n=e===void 0?void 0:t.imageFor?.(e);n!==void 0&&o.attrSet(`src`,n)}return s(e,n,r,i,a)},t.fence){let{pre:e,code:n}=t.fence,r=(t,r)=>{let a=t[r],o=a.info.trim().split(/\s+/g)[0],s=o?` language-${i.utils.escapeHtml(o)}`:``;return`<pre class="${e}"><code class="${n}${s}">${i.utils.escapeHtml(a.content)}</code></pre>\n`};i.renderer.rules.fence=r,i.renderer.rules.code_block=r}let c=t.classes;return c&&i.core.ruler.push(`prose-classes`,e=>{for(let t of e.tokens)di(t,c);return!0}),{html:i.render(e),toc:a}}var pi=`admin/backup.md,admin/config-files.md,admin/env-vars.md,admin/index.md,admin/logs.md,admin/ports.md,admin/reac-configuration.md,admin/services.md,admin/state-and-sessions.md,architecture/decisions/0001-native-reac-not-aes67.md,architecture/decisions/0002-pipewire-native-summing-mod-host-inserts-only.md,architecture/decisions/0003-server-single-source-of-truth.md,architecture/decisions/0004-canonical-model-and-adapters.md,architecture/decisions/0005-declarative-desired-graph-reconcile.md,architecture/decisions/0006-ordered-processor-channel-strip.md,architecture/decisions/0007-persist-routing-by-name-not-id.md,architecture/decisions/0008-dca-as-control-domain-gain-coupling.md,architecture/decisions/0009-c-for-hot-paths-pipewire-node-boundary.md,architecture/decisions/0010-metadata-driven-plugin-editor.md,architecture/decisions/0011-fader-position-and-db-with-per-adapter-scale.md,architecture/decisions/0012-adapter-manager-menus-and-files.md,architecture/decisions/0013-telemetry-measured-in-the-engine.md,architecture/decisions/0014-multi-modal-input.md,architecture/decisions/0015-modular-multi-window-web-ui.md,architecture/decisions/0016-gpl3-no-agpl-code-copied.md,architecture/decisions/0017-per-destination-output-trim-floor.md,architecture/decisions/0018-clock-force-rate-live-lever-hardware-probe.md,architecture/decisions/0019-cue-solo-monitor-bus-never-the-mains.md,architecture/decisions/0020-plugin-tiers-fixed-by-measured-latency.md,architecture/decisions/0021-fx-send-return-channels-native-delay-reverb.md,architecture/decisions/README.md,architecture/engine-and-libraries.md,architecture/index.md,architecture/libraries.md,architecture/native-dsp-vs-modhost-inserts.md,architecture/one-summing-bus.md,architecture/overview.md,architecture/plugin-panels.md,architecture/row-grammar-and-conformance.md,architecture/technical-manual.md,hardware/clocking-and-sample-rate.md,hardware/index.md,hardware/reac-boxes.md,hardware/wiring-and-nic.md,index.md,install/first-boot.md,install/first-session.md,install/image.md,install/index.md,install/packages.md,install/services.md,install/trust-the-console.md,install/upgrading.md,manual/alignment.md,manual/channel-strip.md,manual/cue-solo.md,manual/eq-dynamics.md,manual/fbs.md,manual/head-amp.md,manual/hrp.md,manual/index.md,manual/keyboard.md,manual/layouts.md,manual/lcr.md,manual/look.md,manual/matrix-outputs.md,manual/menus.md,manual/metering-latency.md,manual/patchbay.md,manual/plugin-catalog/analysis.md,manual/plugin-catalog/delay.md,manual/plugin-catalog/dynamics.md,manual/plugin-catalog/equalisers.md,manual/plugin-catalog/filters.md,manual/plugin-catalog/index.md,manual/plugin-catalog/instruments.md,manual/plugin-catalog/midi.md,manual/plugin-catalog/modulation.md,manual/plugin-catalog/pitch-and-spectral.md,manual/plugin-catalog/recommendations.md,manual/plugin-catalog/reverb.md,manual/plugin-catalog/saturation-and-amps.md,manual/plugin-catalog/spatial.md,manual/plugin-catalog/uncategorised.md,manual/plugin-catalog/utility.md,manual/plugins.md,manual/reac-clock.md,manual/recording.md,manual/room.md,manual/rta.md,manual/scenes-sessions.md,manual/sends-buses-dcas.md,manual/setup.md,manual/surface.md,manual/talkback.md,troubleshooting/box-not-establishing.md,troubleshooting/clock-master-profile.md,troubleshooting/granulated-audio.md,troubleshooting/index.md,troubleshooting/plugin-catalog-empty.md,troubleshooting/poisoned-autosave.md,troubleshooting/silent-main.md,troubleshooting/web-ui-cannot-reach-server.md,troubleshooting/xrun-driver-election.md`.split(`,`),mi=[`data-manual-layer`,`lang`],hi={key:0,class:`manual-layer-fallback mb-6 rounded border border-edge bg-surface px-4 py-3 text-sm text-warn`,"data-manual-layer-fallback":``},gi=[`innerHTML`],_i={class:`manual-layer-version mt-10 font-mono text-xs text-ink-faint`},vi=Object.assign(r({__name:`ManualLayerPage`,props:{page:{},locale:{}},setup(e){let r=e,s=d().app.baseURL;function u(e,t){if(!e.endsWith(`.md`)||pi!==null&&!pi.includes(e))return;let n=ui(e),i=r.locale!==`en`&&Ae.includes(e)?`${r.locale}/`:``;return`${s}${i}docs${n===``?``:`/${n}`}${t}`}let f=a(()=>fi(r.page.source,{docPath:r.page.docPath,baseURL:s,routeFor:u}).html);return(r,a)=>(t(),i(`article`,{class:`manual-layer-page mx-auto w-full max-w-3xl px-6 py-12`,"data-manual-layer":c(Se),lang:e.page.locale},[e.page.fallback?(t(),i(`p`,hi,l(c(Ne)(`notTranslated`,e.locale)),1)):n(``,!0),o(`div`,{class:`doc-body manual-layer-body`,innerHTML:c(f)},null,8,gi),o(`p`,_i,l(c(Ne)(`fromLayer`,e.locale).replace(`{version}`,c(Se))),1)],8,mi))}}),{__name:`ManualLayerPage`}),yi=r({__name:`ManualLayerRoute`,setup(e){let r=p(),i=u().$i18n,o=a(()=>i?.locale.value??`en`),l=a(()=>r.path.replace(/^\/[a-z]{2}(?=\/docs\/)/,``)),d=a(()=>Me(l.value,o.value));if(!d.value)throw f({statusCode:404,statusMessage:`The manual layer has no page at ${l.value}`,fatal:!0});return m(()=>({title:`OpenMixer — ${d.value?.title??`Manual`}`})),(e,r)=>{let i=vi;return c(d)?(t(),s(i,{key:0,page:c(d),locale:c(o)},null,8,[`page`,`locale`])):n(``,!0)}}});export{yi as default};