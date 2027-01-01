<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- Copyright (C) 2026 Pau Aliagas -->
# The grammar of the contract's text forms

What a name, a code, a reference, a version or a number looks like when it is written as text is stated once, in
[`grammar/contract.abnf`](../grammar/contract.abnf) (RFC 5234, RFC 7405), one production each. Nothing else defines a
form: a pattern in a schema, a module or a script is the production's own, and `test/text-form.test.mjs` refuses one
that is spelled in another way.

## How each language holds a production

| where | how |
|---|---|
| TypeScript and the tools | `textForm('<production>')` of `src/lib/text-form.mts`, the module `tools/text-form-ts.mjs` writes from the grammar; `--check` refuses a module that differs |
| the JSON schemas | `"pattern"` is the production's pattern; the test compares each one |
| shell (`tools/install-contract-dir.sh`, `tools/previous-tag.sh`) | one variable per form at the top of the script, named as the form (`DOMAIN_NAME`), compared by the test |
| C (`src/c/omx_domain.c`) | a scanner per form (`is_name`, `is_lang_tag`, the version reader); the shared verdicts of `test/fixtures/conformance/cases.json` hold it to the same answer as TypeScript |

After an edit of the grammar run `node tools/text-form-ts.mjs`, then the tests: they name every pattern to change.

## Who reads which form

| production | read by |
|---|---|
| `name`, `domain-name`, `domain-id`, `item-name`, `item-uri` | every reader of a contract directory, in TypeScript, C and shell; both schemas |
| `title`, `key`, `camel-name`, `unit-id`, `arg-name` | the domain reader and the schemas |
| `word-id`, `code`, `term-id`, `map-row-id` | the schemas, and `omx-contract validate` (rule `text-form`): a word's `const` is `code` where the item's `x-kind` is `codes`, `term-id` where it is `terms`, `map-row-id` where it is `map`, and `word-id` everywhere else |
| `qualified-word`, `catalog-key` | the catalogs ([contract-dir.md](contract-dir.md), "Domains") |
| `marked-ref` | the description rule `description-ref` ([description-grammar.md](description-grammar.md)): the one brace a description holds |
| `arg-ref` | the sentences (`x-text`) and their `x-args` |
| `term-link` | `x-term` of a map row and the data form's links |
| `version`, `format-version` | `info.version`, `x-since` of an item and of a word, manifests, `x-omx-contract` |
| `version-floor`, `floor` | `--needs` and an owner's `x-requires` |
| `lang-tag` | the file name of a catalog |
| `number` | the command line |
| `int`, `float`, `range` | the numbers of the wire protocol, in text |
| `invariant-line` | the doc comment of a C struct that keeps state ([contract-ratchet.md](contract-ratchet.md)) |

A code has one style, dotted lower case: dots between groups, hyphens inside a word. The name of a constant is
`UPPER_SNAKE`, its value is not.

## Forms other owners keep

The wire protocol's messages are plugin-hostd-protocol's (`grammar/core.abnf`), and the console's addresses are its path
templates. They take the names above for the parts they share, and state only what is theirs.
