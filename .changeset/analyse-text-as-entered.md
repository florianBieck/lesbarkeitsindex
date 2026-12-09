---
'backend': minor
'@lesbarkeitsindex/frontend': minor
'@lesbarkeitsindex/api-client': minor
---

The text is analysed exactly as entered: the Texttyp (Fließtext or Liste) and the title detection are gone. The Texttyp switch and the title block no longer appear, the result always says "LIX nach Bamberger", and a hint asks for the text without a heading. The API request loses `textType`; the response loses `textType`, `detectedTextType`, `readingUnit` and `title`, and `countReadingUnits` is now `countPhrases`.
