import { test, expect, type Page } from './fixtures';

const SAMPLE_TEXT =
  'Der Hund läuft schnell über die Straße. Die Katze sitzt auf dem Dach. Ein Vogel fliegt am Himmel.';

/** Expand a collapsed PrimeVue Fieldset by clicking its legend toggle button. */
async function expandFieldset(page: Page, legend: string) {
  await page.getByRole('button', { name: legend }).click();
}

/** The plain-text input for the text to analyze (formerly a Quill editor). */
const textInput = (page: Page) => page.getByLabel('Text zur Lesbarkeitsanalyse eingeben');

async function analyze(page: Page, text: string) {
  const editor = textInput(page);
  await editor.fill(text);
  await page.getByRole('button', { name: 'Text analysieren' }).click();
  await expect(page.getByRole('heading', { name: 'Ergebnis' })).toBeVisible({ timeout: 15000 });
}

/** Analyzes text and returns the parsed /calculate response (end-to-end through the API). */
async function analyzeAndCapture(page: Page, text: string) {
  const editor = textInput(page);
  await editor.fill(text);
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/calculate') && r.request().method() === 'POST'),
    page.getByRole('button', { name: 'Text analysieren' }).click(),
  ]);
  await expect(page.getByRole('heading', { name: 'Ergebnis' })).toBeVisible({ timeout: 15000 });
  return (await response.json()) as {
    countWords: number;
    level: number;
    lueLix: number;
    lix: number;
  };
}

test.describe('Homepage', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('renders app header with title and subtitle', async ({ page }) => {
    await expect(page.getByText('Lübecker Lesbarkeitsindex (LÜ-LIX)')).toBeVisible();
    await expect(page.getByText('Entwickelt von Beate Leßmann')).toBeVisible();
  });

  test('renders the introductory text', async ({ page }) => {
    await expect(
      page.getByText('Fügen Sie einen Text ein, um seine Lesbarkeit zu analysieren.'),
    ).toBeVisible();
  });

  test('renders the text input', async ({ page }) => {
    await expect(textInput(page)).toBeVisible();
  });

  test('renders the analyze button', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Text analysieren' })).toBeVisible();
  });

  test('shows placeholder text when no result exists', async ({ page }) => {
    await expect(page.getByText('Noch kein Text analysiert')).toBeVisible();
  });

  test('the website button in the header links to the website in a new tab', async ({ page }) => {
    const link = page.getByRole('link', { name: 'Zur Website' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', 'https://www.beate-lessmann.de');
    await expect(link).toHaveAttribute('target', '_blank');
  });

  test('the header has no menu: the app is a single page without accounts', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Zur Website' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menü' })).toHaveCount(0);
  });

  test('can type text into the editor', async ({ page }) => {
    const editor = textInput(page);
    await editor.fill('Dies ist ein Testtext für die Lesbarkeitsanalyse.');
    await expect(editor).toHaveValue('Dies ist ein Testtext für die Lesbarkeitsanalyse.');
  });

  test('advanced settings expose the surcharge alpha and the four weight labels', async ({
    page,
  }) => {
    await expandFieldset(page, 'Erweiterte Einstellungen');

    // Aufschlag α replaces the former LIX weight (LÜ-LIX = LIX + α·WK).
    await expect(page.getByText('Stärke der Wortkomplexität')).toBeVisible();
    await expect(page.getByText('Drei- und Mehrsilber')).toBeVisible();
    await expect(page.getByText('Konsonantenlauthäufung')).toBeVisible();
    await expect(page.getByText('Mehrgliedrige Grapheme')).toBeVisible();
    await expect(page.getByText('Seltene Grapheme')).toBeVisible();

    // Pre-glossary terms must no longer appear (issue #27).
    await expect(page.getByText('Komplexe Silben')).toHaveCount(0);
    await expect(page.getByText('Schwierige Buchstabenfolgen')).toHaveCount(0);
    await expect(page.getByText('Mehrteilige Buchstabengruppen')).toHaveCount(0);
    await expect(page.getByText('Seltene Buchstaben')).toHaveCount(0);
  });

  test('analyze button returns a result', async ({ page }) => {
    await analyze(page, SAMPLE_TEXT);
  });

  test('result view shows its metric sections after analysis', async ({ page }) => {
    await analyze(page, SAMPLE_TEXT);

    // Collapsed Fieldset legends are rendered (as toggle buttons) even while
    // collapsed. Target the section headers by role — "Wortkomplexität" now also
    // appears as a metric label, so getByText would be ambiguous.
    await expect(page.getByRole('button', { name: 'Lesbarkeitsindizes' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Wortkomplexität' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Verwendete Gewichtung' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Textanalyse' })).toBeVisible();
  });

  test('readability indices are listed in the result', async ({ page }) => {
    await analyze(page, SAMPLE_TEXT);

    await expandFieldset(page, 'Lesbarkeitsindizes');
    // "LÜ-LIX"/"LIX" also appear in the header and intro text, so assert on the
    // unambiguous index labels instead.
    await expect(page.getByText('gSMOG')).toBeVisible();
    await expect(page.getByText('WST4')).toBeVisible();
    await expect(page.getByText('Flesch-Kincaid')).toBeVisible();
  });

  test('weighting section maps each glossary label to its own value (#27)', async ({ page }) => {
    await analyze(page, SAMPLE_TEXT);

    await expandFieldset(page, 'Verwendete Gewichtung');

    // PrimeVue MeterGroup renders each entry as "<label> (<percent>%)", so the
    // weight value sits in the same node as its own label. With the default WK
    // weights (Drei- und Mehrsilber 50, Mehrgliedrige Grapheme 25, je 12,5 für
    // seltene Grapheme/Konsonantenlauthäufung) a swapped display would attach
    // the wrong value. The two distinct values guard the mapping.
    await expect(page.getByText('Drei- und Mehrsilber (50%)')).toBeVisible();
    await expect(page.getByText('Mehrgliedrige Grapheme (25%)')).toBeVisible();
    await expect(page.getByText('Seltene Grapheme (13%)')).toBeVisible();
    await expect(page.getByText('Konsonantenlauthäufung (13%)')).toBeVisible();

    // The LIX no longer carries its own weight in the surcharge model.
    await expect(page.getByText('Lesbarkeitsindex (LIX) (')).toHaveCount(0);

    // The old terms must not appear anywhere in the result UI.
    await expect(page.getByText('Komplexe Silben')).toHaveCount(0);
    await expect(page.getByText('Schwierige Buchstabenfolgen')).toHaveCount(0);
    await expect(page.getByText('Mehrteilige Buchstabengruppen')).toHaveCount(0);
    await expect(page.getByText('Seltene Buchstaben')).toHaveCount(0);
  });

  test('analyses the text as entered: no Texttyp switch, no title block', async ({ page }) => {
    await expect(page.getByText('Bitte den Text ohne Überschrift einfügen.')).toBeVisible();
    await expect(page.getByText('Texttyp')).toHaveCount(0);

    const editor = textInput(page);
    await editor.click();
    await page.keyboard.type('Der Igel');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Igel sind nachtaktive Tiere. Sie schlafen am Tag.');

    await page.getByRole('button', { name: 'Text analysieren' }).click();
    await expect(page.getByRole('heading', { name: 'Ergebnis' })).toBeVisible({ timeout: 15000 });

    await expect(page.getByText('Titel — fließt in keine Kennzahl ein')).toHaveCount(0);
    await expect(page.getByText('Leseeinheit')).toHaveCount(0);
  });

  test('result shows Niveaustufe, Schwierigkeit (LÜ-LIX) and Umfang as separate dimensions', async ({
    page,
  }) => {
    await analyze(page, SAMPLE_TEXT);

    await expect(page.getByText(/Niveaustufe \d/).first()).toBeVisible();
    await expect(page.getByText('Schwierigkeit')).toBeVisible();
    await expect(page.getByText('Umfang')).toBeVisible();
  });

  test('doubled text yields the same difficulty at double the Umfang (AC5)', async ({ page }) => {
    const single = 'Der Hund läuft schnell über die Straße. Die Katze sitzt auf dem Dach.';
    const doubled = `${single} ${single}`;

    const first = await analyzeAndCapture(page, single);
    const second = await analyzeAndCapture(page, doubled);

    // Umfang verdoppelt sich ...
    expect(second.countWords).toBe(2 * first.countWords);
    // ... die Schwierigkeit bleibt gleich (Längen-invariant).
    expect(second.level).toBe(first.level);
    expect(Number(second.lueLix)).toBeCloseTo(Number(first.lueLix), 5);
    expect(Number(second.lix)).toBeCloseTo(Number(first.lix), 5);
  });
});
