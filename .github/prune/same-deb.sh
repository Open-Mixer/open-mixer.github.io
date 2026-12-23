#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
#
#   same-deb.sh expect.txt <the plan's preferences file> > same.txt
#
# The installs of expect.mjs that the plan cannot change: apt, simulating (-s), picks the same packages for them with
# the plan's pins and without them. The check of prune.yml installs every other line for real, as it did all of them
# before (2026-12-22: 363 installs in trixie amd64, over the job's 60 minutes, so nothing was pruned for days). One
# line per spec, as expect.mjs wrote it (the packages of one install, comma separated).
#
# "Without them" is apt with a copy of the preferences directory that lacks the plan's file: the staging channel's own
# pin stays in both. What it does not prove: that the unchanged package installs without a file conflict or a failing
# maintainer script. A deletion cannot cause either in a transaction it does not change.
#
# PRE: the plan's preferences file is in the directory apt reads, and the index is up to date.
# Exit 0: the answer is complete. 1: the pins are not in force, so "the same" would mean nothing: a build the plan
# deletes does not have priority -1 with them, or has it without them, or is not served. Nothing is printed then.
# 2: a usage error.
set -uo pipefail

# the transaction apt would run, one "Inst" line per package with its version and origin; apt's own status
simulate() {
	apt-get -s -q "$@" 2>/dev/null | grep '^Inst '
	return "${PIPESTATUS[0]}"
}

# one spec: printed when both simulations succeed and are equal. An empty one (already installed) proves nothing.
if [ "${1:-}" = --one ]; then
	specs=${4//,/ }
	# shellcheck disable=SC2086 # one word per package
	planned=$(simulate install $specs) || exit 0
	# shellcheck disable=SC2086
	served=$(simulate -o "Dir::Etc::PreferencesParts=$3" install $specs) || exit 0
	if [ -n "$planned" ] && [ "$planned" = "$served" ]; then printf '%s\n' "$4"; fi
	exit 0
fi

if [ $# != 2 ] || [ ! -f "$1" ] || [ ! -f "$2" ]; then echo "usage: same-deb.sh expect.txt <preferences file>" >&2; exit 2; fi
expect=$1 pref=$2
specs=$(awk '$1 == "install" {print $2}' "$expect")
[ -n "$specs" ] || exit 0

tmp=$(mktemp -d) || exit 1
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/served"
for f in "$(dirname "$pref")"/*; do
	if [ -f "$f" ] && [ "$f" != "$pref" ]; then cp "$f" "$tmp/served/"; fi
done

# the priority apt gives one version of a package: the version table's lines are "[***] <version> <priority>"
priority() {
	local name=$1 version=$2
	shift 2
	apt-cache "$@" policy "$name" | awk -v v="$version" '{ i = $1 == "***" ? 2 : 1 } NF == i + 1 && $i == v { print $(i + 1); exit }'
}
wrong=0
while read -r what name version; do
	[ "$what" = mask ] || continue
	planned=$(priority "$name" "$version")
	served=$(priority "$name" "$version" -o "Dir::Etc::PreferencesParts=$tmp/served")
	if [ "$planned" != -1 ] || [ -z "$served" ] || [ "$served" = -1 ]; then
		echo "::error::same-deb: $name $version has priority '$planned' with the plan's pins and '$served' without them" >&2
		wrong=1
	fi
done < "$expect"
[ "$wrong" = 0 ] || exit 1

printf '%s\n' "$specs" | xargs -P "$(nproc)" -n 1 bash "$0" --one -- "$tmp/served" > "$tmp/same" || exit 1
# the order of expect.txt, whichever simulation ended first
printf '%s\n' "$specs" | grep -xFf "$tmp/same" || true
