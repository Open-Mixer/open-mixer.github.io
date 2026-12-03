#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
#
# What one prune run prunes, as GITHUB_OUTPUT lines (tree, prefix, apply, newest, batch, drop), from the event that
# started it (#35):
#   schedule            the cron names the tree: '17 2 * * *' the root (.), '17 5 * * *' staging; newest 2, batch 10,
#                       applied, no drop. Any other cron is refused: a schedule added without a tree here prunes nothing.
#   workflow_dispatch   the inputs, checked: tree . or staging, newest and batch whole numbers of at least 1 (batch may
#                       be empty: every package), apply true or false.
# prefix is the tree's path in the channel and its URL, with the slash: empty for the root, staging/ for staging.
# The environment: EVENT, SCHEDULE, IN_TREE, IN_APPLY, IN_NEWEST, IN_BATCH, IN_DROP.
set -euo pipefail
die() { echo "::error::$*" >&2; exit 1; }

if [ "${EVENT:-}" = schedule ]; then
    case ${SCHEDULE:-} in
        '17 2 * * *') tree=. ;;
        '17 5 * * *') tree=staging ;;
        *) die "the schedule '${SCHEDULE:-}' names no tree (run-inputs.sh)" ;;
    esac
    apply=true newest=2 batch=10 drop=
else
    tree=${IN_TREE:-.} apply=${IN_APPLY:-false} newest=${IN_NEWEST:-2} batch=${IN_BATCH:-} drop=${IN_DROP:-}
fi
case $tree in .) prefix= ;; staging) prefix=staging/ ;; *) die "tree is . or staging, not '$tree'" ;; esac
case $apply in true | false) ;; *) die "apply is true or false, not '$apply'" ;; esac
[[ $newest =~ ^[1-9][0-9]*$ ]] || die "newest is a whole number of at least 1, not '$newest'"
[ -z "$batch" ] || [[ $batch =~ ^[1-9][0-9]*$ ]] || die "batch is empty or a whole number of at least 1, not '$batch'"
[ -z "$batch" ] || [ -z "$drop" ] || die "batch prunes the oldest packages and drop names its own: give one of them"
printf '%s=%s\n' tree "$tree" prefix "$prefix" apply "$apply" newest "$newest" batch "$batch" drop "$drop"
echo "prune: ${EVENT:-dispatch} tree=$tree newest=$newest batch=${batch:-all} apply=$apply${drop:+ drop=$drop}" >&2
