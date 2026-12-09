# Text is analysed as entered

The app shaped a text before it measured it. It detected a Texttyp (Fließtext or Liste,
[ADR 0002](./0002-leseeinheit-is-the-line-for-a-liste.md)): a text whose lines mostly lacked
closing punctuation was a Liste, its lines replaced its sentences as the unit of every
sentence-based value, and a switch under the text field let the visitor override the
detection. It also treated a short first line without closing punctuation as a title, showed
it on the result and left it out of every number.

Four things spoke against this:

- **It is hard to explain.** A teacher had to understand "Texttyp" and "Leseeinheit" to read
  a result, in a tool that is meant to be self-explanatory.
- **The value for a Liste is of little use.** With the line as the unit, the LIX is not a LIX
  nach Bamberger and cannot be compared with the literature or with other tools.
- **The detection can misfire.** A poem, a dialogue or a text without closing punctuation
  counts as a Liste, and the numbers change without a visible reason.
- **Reading lists are not a use case the tool needs to support.**

Decision (2026-12-09, by the owner): the app analyses the text exactly as it was entered.
This supersedes ADR 0002.

- **No Texttyp.** Detection, switch and the line as a unit are gone. The sentence, as the R
  sidecar finds it, is the only unit of sentence-based values, and the result always says
  "LIX nach Bamberger".
- **No title detection.** The whole text goes to the R sidecar and every line counts.
- **The page says so.** A line under the text field asks for the text without a heading, and
  the documentation page says the tool is for running text with whole sentences.
- **The API loses the fields.** The request has no `textType`; the response has no
  `textType`, `detectedTextType`, `readingUnit` or `title`. `countReadingUnits` is now
  `countPhrases`, the number of sentences.

## Considered options

- **Keep the detection and hide the switch and labels:** keeps the behaviour that needs
  explaining and removes the explanation, so the same text can get different numbers for no
  visible reason.
- **Warn or refuse when a text looks like a list:** keeps the heuristic that misfires, under
  a new name.
- **Keep title detection alone:** it is the same kind of hidden rule, and after the Texttyp
  is gone it would also swallow the first entry of a pasted list.

## Consequences

- A word list has no sentence ends, counts as one very long sentence and gets a very high
  LIX. This is the problem ADR 0002 solved; it is now accepted and documented on the page.
- A heading that is pasted along counts as text, so a visitor who overlooks the hint gets a
  result that includes it.
- Results change for texts that were entered with a heading or detected as a Liste. All
  other texts keep their numbers.
- The calibration report of 2026-06-17 (`docs/calibration/2026-06-17-kinderkurztexte.md`)
  stays as a record of its time. Its findings on the Liste sample kt-05 and on the Texttyp
  detection no longer apply; the calibration script now sends its texts without headings and
  without the list sample.
