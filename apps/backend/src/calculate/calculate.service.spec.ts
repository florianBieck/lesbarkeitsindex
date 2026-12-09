import { describe, test, expect, vi } from 'vitest';
import { InternalServerErrorException, ServiceUnavailableException } from '@nestjs/common';
import { CalculateService } from './calculate.service.js';

type DefaultConfigParam = ConstructorParameters<typeof CalculateService>[0];
type SidecarParam = ConstructorParameters<typeof CalculateService>[1];

const BODY_ANALYSIS = {
  sentences: ['Igel sind nachtaktive Tiere.'],
  words: ['Igel', 'sind', 'nachtaktive', 'Tiere'],
  syllablesPerWord: [2, 1, 4, 2],
  posTags: ['NN', 'VAFIN', 'ADJA', 'NN'],
};

/** Standardkonfiguration, wie DefaultConfigService.read sie aus der config.json liefert. */
const DEFAULT_CONFIG = {
  alpha: 0.3,
  weightComplexSyllables: 50,
  weightMultiMemberedGraphemes: 25,
  weightRareGraphemes: 12.5,
  weightConsonantClusters: 12.5,
  impressumUrl: 'https://example.org/impressum',
};

function makeService() {
  const readDefaultConfigMock = vi.fn(async () => DEFAULT_CONFIG);
  const analyzeTextMock = vi.fn(async () => BODY_ANALYSIS);
  const defaultConfigMock = { read: readDefaultConfigMock };
  const rSidecarMock = { analyzeText: analyzeTextMock };
  const service = new CalculateService(
    defaultConfigMock as unknown as DefaultConfigParam,
    rSidecarMock as unknown as SidecarParam,
  );
  return { service, analyzeTextMock, readDefaultConfigMock };
}

describe('CalculateService', () => {
  test('übergibt den Text samt kurzer erster Zeile unverändert an den R-Sidecar (ADR 0009)', async () => {
    const { service, analyzeTextMock } = makeService();
    const text = 'Der Igel\nIgel sind nachtaktive Tiere.';

    await service.calculate({ text, overrides: {} });

    expect(analyzeTextMock).toHaveBeenCalledExactlyOnceWith(text);
  });

  test('übergibt einzeiligen Text vollständig an den R-Sidecar', async () => {
    const { service, analyzeTextMock } = makeService();

    await service.calculate({
      text: 'Igel sind nachtaktive Tiere.',
      overrides: {},
    });

    expect(analyzeTextMock).toHaveBeenCalledExactlyOnceWith('Igel sind nachtaktive Tiere.');
  });

  test('übergibt Text mit Satzzeichen-Erstzeile vollständig an den R-Sidecar', async () => {
    const { service, analyzeTextMock } = makeService();
    const text = 'Das ist ein Satz.\nWeiter geht es hier.';

    await service.calculate({ text, overrides: {} });

    expect(analyzeTextMock).toHaveBeenCalledExactlyOnceWith(text);
  });

  test('liefert den eingegebenen Text und die Kennzahlen der Analyse zurück', async () => {
    const { service } = makeService();
    const text = 'Der Igel\nIgel sind nachtaktive Tiere.';

    const result = await service.calculate({ text, overrides: {} });

    expect(result.text).toBe(text);
    expect(result.countWords).toBe(4);
    expect(result.countPhrases).toBe(1);
    expect(result).not.toHaveProperty('title');
    expect(result).not.toHaveProperty('textType');
  });

  test('liefert die Standardkonfiguration als fünf Zahlen in result.config', async () => {
    const { service } = makeService();

    const result = await service.calculate({
      text: 'Der Igel\nIgel sind nachtaktive Tiere.',
      overrides: {},
    });

    expect(result.config).toEqual({
      alpha: 0.3,
      weightComplexSyllables: 50,
      weightMultiMemberedGraphemes: 25,
      weightRareGraphemes: 12.5,
      weightConsonantClusters: 12.5,
    });
  });

  test('Overrides der Anfrage ersetzen einzelne Standardwerte in result.config', async () => {
    const { service } = makeService();

    const result = await service.calculate({
      text: 'Igel sind nachtaktive Tiere.',
      overrides: { alpha: 1, weightRareGraphemes: 40 },
    });

    expect(result.config).toEqual({
      alpha: 1,
      weightComplexSyllables: 50,
      weightMultiMemberedGraphemes: 25,
      weightRareGraphemes: 40,
      weightConsonantClusters: 12.5,
    });
  });

  test('eine fehlerhafte Konfiguration bricht ab, bevor der R-Sidecar gerufen wird', async () => {
    const { service, analyzeTextMock, readDefaultConfigMock } = makeService();
    const configError = new InternalServerErrorException('Konfiguration fehlerhaft');
    readDefaultConfigMock.mockRejectedValueOnce(configError);

    await expect(
      service.calculate({ text: 'Igel sind nachtaktive Tiere.', overrides: {} }),
    ).rejects.toBe(configError);
    expect(analyzeTextMock).not.toHaveBeenCalled();
  });

  test('die Antwort trägt keine Datenbankfelder', async () => {
    const { service } = makeService();

    const result = await service.calculate({ text: 'Igel sind nachtaktive Tiere.', overrides: {} });

    expect(result).not.toHaveProperty('id');
    expect(result).not.toHaveProperty('createdAt');
    expect(result).not.toHaveProperty('configId');
  });

  test('übersetzt R-Sidecar-Fehler in ServiceUnavailableException', async () => {
    const { service, analyzeTextMock } = makeService();
    analyzeTextMock.mockRejectedValueOnce(
      new Error('R sidecar unreachable at http://localhost:8787: fetch failed'),
    );

    await expect(
      service.calculate({ text: 'Der Igel\nIgel schlafen.', overrides: {} }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  test('übersetzt sonstige Fehler in InternalServerErrorException', async () => {
    const { service, analyzeTextMock } = makeService();
    analyzeTextMock.mockRejectedValueOnce(new Error('kaputt'));

    await expect(
      service.calculate({ text: 'Der Igel\nIgel schlafen.', overrides: {} }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
