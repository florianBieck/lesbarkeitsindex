import type { TextAnalysis } from '../../r-sidecar/r-sidecar.service.js';

import {
  calculateAverageWordLength,
  calculateAverageCharsPerSyllable,
  calculateAverageSyllablesPerWord,
  calculateAveragePhraseLength,
  calculateAverageSyllablesPerPhrase,
  calculateProportionOfLongWords,
} from './basic-metrics.js';
import {
  calculateLix,
  calculateGsmog,
  calculateFleschKincaid,
  calculateWstf,
  calculateRix,
} from './indices.js';
import {
  calculateProNIndex,
  calculateSubordinateClauseRatio,
  calculatePassiveCount,
  calculateNominalizations,
} from './linguistic-features.js';
import {
  calculateTTR,
  calculateAbbreviations,
  calculateNumbers,
  calculateSpecialCharacters,
} from './text-features.js';
import { calculateLueLix, calculateLevel } from './score-model.js';
import { computeWordComplexity } from './word-complexity.js';

/**
 * Effektive Konfiguration des Aufschlagsmodells: Aufschlagskoeffizient α plus die
 * vier Gewichte der Wortkomplexitäts-Komponenten. Der Service löst die
 * Request-Overrides vorab auf.
 */
export interface ConfigWeights {
  readonly alpha: number;
  readonly weightComplexSyllables: number;
  readonly weightMultiMemberedGraphemes: number;
  readonly weightRareGraphemes: number;
  readonly weightConsonantClusters: number;
}

/**
 * Berechnet alle Kennzahlen aus dem eingegebenen Text und seiner Sidecar-Analyse.
 *
 * Der Text wird analysiert, wie er eingegeben wurde (ADR 0009): `analysis` ist
 * die Analyse von genau `text`, und der Nenner aller satzbezogenen Maße ist die
 * Satzzahl dieser Analyse. Es gibt keinen Texttyp und keine Titel-Erkennung.
 */
export function computeReadability(text: string, analysis: TextAnalysis, config: ConfigWeights) {
  const { sentences, words, syllablesPerWord, posTags } = analysis;

  const countPhrases = sentences.length;

  const countWords = words.length;
  // Wortkomplexität (ADR 0001): die vier WK-Komponente-Zähler, ihre Coverage-Anteile
  // und der gewichtete Mittelwert leben in word-complexity.ts. computeReadability
  // verteilt nur noch die acht Komponentenfelder ins Ergebnis.
  const { wordComplexity, components } = computeWordComplexity(words, syllablesPerWord, {
    complexSyllables: config.weightComplexSyllables,
    multiMemberedGraphemes: config.weightMultiMemberedGraphemes,
    rareGraphemes: config.weightRareGraphemes,
    consonantClusters: config.weightConsonantClusters,
  });
  const {
    countWordsWithComplexSyllables,
    countWordsWithConsonantClusters,
    countWordsWithMultiMemberedGraphemes,
    countWordsWithRareGraphemes,
    proportionOfWordsWithComplexSyllables,
    proportionOfWordsWithConsonantClusters,
    proportionOfWordsWithMultiMemberedGraphemes,
    proportionOfWordsWithRareGraphemes,
  } = components;
  const countAbbreviations = calculateAbbreviations(words);
  const countNumbers = calculateNumbers(words);
  const countSpecialCharacters = calculateSpecialCharacters(text);
  const averageWordLength = calculateAverageWordLength(words);
  const averageCharsPerSyllable = calculateAverageCharsPerSyllable(words, syllablesPerWord);
  const averageSyllablesPerWord = calculateAverageSyllablesPerWord(syllablesPerWord);
  const averagePhraseLength = calculateAveragePhraseLength(words, countPhrases);
  const averageSyllablesPerPhrase = calculateAverageSyllablesPerPhrase(
    countPhrases,
    syllablesPerWord,
  );
  const proportionOfLongWords = calculateProportionOfLongWords(words);
  const lix = calculateLix(words, countPhrases);
  const gsmog = calculateGsmog(countPhrases, syllablesPerWord);
  const fleschKincaid = calculateFleschKincaid(words, countPhrases, syllablesPerWord);
  const wst4 = calculateWstf(words, countPhrases, syllablesPerWord);
  const ttr = calculateTTR(words);
  const proNIndex = calculateProNIndex(posTags);
  const subordinateClauseRatio = calculateSubordinateClauseRatio(posTags, countPhrases);
  const passiveCount = calculatePassiveCount(words, posTags);
  const nominalizationCount = calculateNominalizations(words, posTags);
  const rix = calculateRix(
    words,
    countPhrases,
    passiveCount,
    subordinateClauseRatio,
    nominalizationCount,
  );

  const lueLix = calculateLueLix(lix, wordComplexity, config.alpha);
  const level = calculateLevel(lueLix);

  const totalSyllables = syllablesPerWord.reduce((sum, c) => sum + c, 0);
  const wordsWithOneSyllable = words.filter((_, i) => syllablesPerWord[i] === 1);
  const wordsWithTwoSyllables = words.filter((_, i) => syllablesPerWord[i] === 2);
  const wordsWithThreeSyllables = words.filter((_, i) => syllablesPerWord[i] === 3);
  const wordsWithFourSyllables = words.filter((_, i) => syllablesPerWord[i] === 4);
  const wordsWithFiveSyllables = words.filter((_, i) => syllablesPerWord[i] >= 5);

  return {
    countWords,
    countSyllables: totalSyllables,
    countWordsWithComplexSyllables,
    countWordsWithConsonantClusters,
    countWordsWithMultiMemberedGraphemes,
    countWordsWithRareGraphemes,
    countWordsWithOneSyllable: wordsWithOneSyllable.length,
    countWordsWithTwoSyllable: wordsWithTwoSyllables.length,
    countWordsWithThreeSyllable: wordsWithThreeSyllables.length,
    countWordsWithFourSyllable: wordsWithFourSyllables.length,
    countWordsWithFiveSyllable: wordsWithFiveSyllables.length,
    averageWordLength,
    averageCharsPerSyllable,
    averageSyllablesPerWord,
    averagePhraseLength,
    averageSyllablesPerPhrase,
    proportionOfLongWords,
    proportionOfWordsWithComplexSyllables,
    proportionOfWordsWithConsonantClusters,
    proportionOfWordsWithMultiMemberedGraphemes,
    proportionOfWordsWithRareGraphemes,
    lix,
    ttr,
    countAbbreviations,
    countNumbers,
    countSpecialCharacters,
    proNIndex,
    subordinateClauseRatio,
    passiveCount,
    nominalizationCount,
    ratte: rix,
    gsmog,
    wst4,
    fleschKincaid,
    wordComplexity,
    lueLix,
    level,
    countPhrases,
    text,
    words: [...words],
    wordsWithOneSyllable,
    wordsWithTwoSyllables,
    wordsWithThreeSyllables,
    wordsWithFourSyllables,
    wordsWithFiveSyllables,
    phrases: [...sentences],
  };
}
