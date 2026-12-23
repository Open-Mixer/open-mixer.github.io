#!/usr/bin/python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Pau Aliagas <linuxnow@gmail.com>
#
#   same-rpm.py expect.txt > same.txt
#
# The installs of expect.mjs that the plan cannot change: dnf's own solver, asked once with the plan's deletions
# excluded and once without, picks the same packages for them. The check of prune.yml installs every other line for
# real, as it did all of them before (2026-12-22: 456 installs in fc45 x86_64, over the job's 60 minutes, so
# nothing was pruned for days). One line per spec, as expect.mjs wrote it.
#
# What it does not prove: that the unchanged package installs without a file conflict or a failing scriptlet. A
# deletion cannot cause either in a transaction it does not change.
#
# Exit 0: the answer is complete. 1: the masks are not in force, so "the same" would mean nothing: a build the plan
# deletes is still seen with the masks, or is not in the channel as served. Nothing is printed then.
# 2: a usage error.
import sys

import libdnf5


def base(masks):
    """The configured repositories, without the builds in masks.

    PRE: the channel's repository files are installed. POST: every enabled repository is loaded.
    """
    b = libdnf5.base.Base()
    b.load_config()
    if masks:
        b.get_config().excludepkgs = tuple(masks)
    b.setup()
    sack = b.get_repo_sack()
    sack.create_repos_from_system_configuration()
    sack.load_repos()
    return b


def seen(b, nevra):
    """Whether b's repositories offer the build nevra (name-version-release.arch, no epoch: the form of a mask)."""
    q = libdnf5.rpm.PackageQuery(b)
    q.filter_available()
    q.filter_nevra([nevra])
    return not q.empty()


def transaction(b, spec):
    """What `dnf install spec` would do in b: a sorted list of (action, build), or None when it does not resolve."""
    goal = libdnf5.base.Goal(b)
    goal.add_install(spec)
    t = goal.resolve()
    if t.get_problems() != libdnf5.base.GoalProblem_NO_PROBLEM:
        return None
    return sorted((p.get_action(), p.get_package().get_nevra()) for p in t.get_transaction_packages())


def main(argv):
    if len(argv) != 2:
        print("usage: same-rpm.py expect.txt", file=sys.stderr)
        return 2
    with open(argv[1], encoding="utf-8") as f:
        rows = [line.split() for line in f]
    masks = [r[1] for r in rows if r[:1] == ["mask"]]
    specs = [r[1] for r in rows if r[:1] == ["install"]]
    if not specs:
        return 0
    served, planned = base([]), base(masks)
    wrong = [f"{m} is still seen with the masks" for m in masks if seen(planned, m)]
    wrong += [f"{m} is not in the channel as served" for m in masks if not seen(served, m)]
    if wrong:
        for w in wrong:
            print(f"::error::same-rpm: {w}", file=sys.stderr)
        return 1
    for spec in specs:
        plan = transaction(planned, spec)
        # an empty transaction (already installed) proves nothing about the channel: installed for real
        if plan and plan == transaction(served, spec):
            print(spec)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
