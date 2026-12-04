#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
# The prune's tree is still the one its plan was made from, and so is main.
#
#   unmoved.sh <channel checkout> <planned sha> [<branch>]
#
# The plan job decides what to keep and delete on main at one commit; the apply jobs pull main again, maybe an hour
# later (2026-11-09: they waited that long for a runner). A release that published in between left its packages
# in the tree, and the prune, regenerating the dnf metadata from its own older tree and carrying it over the new
# one, pushed metadata that did not list them: a silent downgrade for every user. So the apply stops, and pushes
# nothing, as soon as the checkout it works in, or main itself, is anything but the planned commit. It is run
# after the pull, right before the metadata is regenerated, and right before the push.
#
# Stopping rather than replaying the deletions over the new main: the plan (newest per package, the pins, the
# installability closure) and the install checks after the push are a function of the planned tree, so a tree
# that grew since is not one the plan proves anything about. A re-run plans again over it.
#
# The push itself cannot get around this: the commit the deb job pushes has the planned commit as its parent and
# channel-push never forces, so a main that moved after the last check refuses it as not a fast-forward.
#
# PRUNED (space-separated channel paths, prune.yml sets <prefix>rpm <prefix>deb) narrows "moved" to the pruned tree:
# a commit since the plan that changes nothing under those paths (a devel wave publishing into devel/<wave>, the
# docs) leaves the plan's tree as it was, so it does not stop the prune. 2026-12-04: every scheduled prune stopped
# on devel-wave publishes while the site grew past the Pages limit (run 47349328867, main moved by n28 only).
# Without PRUNED any move stops it, as before. The push stays unforced: after the deb job's pull, any publish
# refuses it as not a fast-forward.
#
# PUBLISH_TOKEN (optional) authenticates the fetch, as channel-pull does.
set -euo pipefail

dir=${1:?usage: unmoved.sh <channel checkout> <planned sha> [<branch>]}
planned=${2:?usage: unmoved.sh <channel checkout> <planned sha> [<branch>]}
branch=${3:-main}

read -r -a pruned <<< "${PRUNED:-}"
auth=()
if [ -n "${PUBLISH_TOKEN:-}" ]; then
    basic=$(printf 'x-access-token:%s' "$PUBLISH_TOKEN" | base64 -w0)
    echo "::add-mask::$basic"
    auth=(-c "http.https://github.com/.extraheader=AUTHORIZATION: basic $basic")
fi

# the object of each pruned path at a commit (its tree or blob id, 'absent' when it has none)
objects() { local p; for p in "${pruned[@]}"; do git -C "$dir" rev-parse -q --verify "$1:$p" 2>/dev/null || echo absent; done; }
# 0 when <commit> carries the planned tree: the planned commit itself, or, with PRUNED, the same objects at every path
same() {
    [ "$1" = "$planned" ] && return 0
    [ ${#pruned[@]} -gt 0 ] || return 1
    git -C "$dir" cat-file -e "$planned^{commit}" 2>/dev/null \
        || git -C "$dir" "${auth[@]}" fetch -q --depth 1 origin "$planned" \
        || { echo "::error::the planned commit $planned cannot be fetched to compare its tree" >&2; return 1; }
    [ "$(objects "$1")" = "$(objects "$planned")" ]
}
what=${PRUNED:+the pruned tree ($PRUNED)}; what=${what:-the tree}

head=$(git -C "$dir" rev-parse HEAD)
if ! same "$head"; then
    echo "::error::the channel was pulled at $head, not at $planned, the commit the plan was made from, and $what changed: main moved since the plan (a publish landed). Nothing was pushed; run the prune again." >&2
    exit 1
fi

git -C "$dir" "${auth[@]}" fetch -q --depth 1 origin "refs/heads/$branch"
tip=$(git -C "$dir" rev-parse FETCH_HEAD)
if ! same "$tip"; then
    echo "::error::$branch is at $tip now, not at $planned, the commit the plan was made from, and $what changed: a publish landed since the plan. Nothing was pushed; run the prune again." >&2
    exit 1
fi
echo "the checkout ($head) and $branch ($tip) carry $what of $planned, the planned commit"
