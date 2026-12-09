const BASE_URL = 'https://api.enem.dev/v1';
const USER_AGENT = 'api-vestibular/0.1 (open-source; github.com/Thg1337/API-VESTIBULAR)';
const DELAY_MS = Number(process.env.ENEM_DELAY_MS ?? '2000');

let lastRequestAt = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForSlot(): Promise<void> {
  const elapsed = Date.now() - lastRequestAt;
  if (lastRequestAt > 0 && elapsed < DELAY_MS) {
    await sleep(DELAY_MS - elapsed);
  }
  lastRequestAt = Date.now();
}

export async function fetchJson<T>(url: string): Promise<T> {
  let lastError: Error | undefined;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await waitForSlot();
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });

    if (response.status === 429 || response.status >= 500) {
      const retryAfter = Number(response.headers.get('Retry-After') ?? '0');
      const wait = retryAfter > 0 ? retryAfter : 5000 * attempt;
      lastError = new Error(`HTTP ${response.status} em ${url}`);
      await sleep(wait);
      continue;
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} em ${url}: ${await response.text()}`);
    }

    return (await response.json()) as T;
  }
  throw lastError ?? new Error(`Falha ao buscar ${url}`);
}

export function examUrl(year: number): string {
  return `${BASE_URL}/exams/${year}`;
}

export function questionUrl(year: number, index: number, language: string | null): string {
  const base = `${BASE_URL}/exams/${year}/questions/${index}`;
  return language ? `${base}?language=${encodeURIComponent(language)}` : base;
}
