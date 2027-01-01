# The description grammar

Owner ruling 2026-12-21. `omx-contract validate` parses the `description` of every
item, word, range parameter, term and map row of every domain it reads. In a contract directory that is every installed
owner's domain. The rules are `src/lib/description-grammar.mts`, and its self-test plants one violation of each rule.

A description is **prose meaning only**. Anything a reader decides on is a field:

| rule | refused in a description | where the fact goes |
|---|---|---|
| `description-unit` | an id or a symbol only a unit can be (`dBFS`, `Hz`, `%`, `dB/oct`); a number with a unit (`400 ms`, `6 dB`, `3 seconds`); a quantity stated in a unit (`in dBFS`, `in milliseconds`, `per beat`) | the word's `x-unit`, a PARAM_UNITS id; a scalar's or a range's `x-unit` |
| `description-param` | a phrase saying what a word takes or carries after it (`a parameter after`, `takes an integer`, `carries the number`, `where the kind takes one`) | the word's `x-param`: `{ "type": "integer" }`, or `{ "$ref": "<domain id>#/components/schemas/<ITEM>" }` |
| `description-ref` | a `{ITEM.word}` whose item is no item of the read, or whose word is none of its words (by const or title) | none: name the word that exists |
| `description-ref` | any other brace (`{skin}`, `{ITEM}`, a lone `{`) | an argument of a sentence is the word's `x-args`; in prose, name the thing without braces |

Another word is named in ONE marked form, `{ITEM.word}`: `{PARAM_UNITS.dBFS}`, `{METER_MEASUREMENTS.gain-reduction}`.
This is the one place a unit's id may stand in prose. Each reference is resolved against every words item of the read,
and against omx-contract's own param domain.

The units are PARAM_UNITS: their ids, their symbols, and the name each unit's English sentence opens with (`Milliseconds.`,
`Hertz, a frequency.`). A unit added there is refused in prose at once. A lower-case id that is also an English word
(`ms`, `s`, `min`, `bar`, `frames`) is refused only after a number or after `in` or `per`.

A sheet has no field for its leaves' units: the leaf names carry them (`alignHz`, `releaseMs`). Its description says
what the sheet is, never a list of the units.
