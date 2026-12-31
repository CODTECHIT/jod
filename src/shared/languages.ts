export interface LanguageOption {
  name: string;
  native: string;
  glyph: string;
}

export const JOD_LANGUAGES: LanguageOption[] = [
  { name: 'Telugu', native: 'తెలుగు', glyph: 'అ' },
  { name: 'Hindi', native: 'हिन्दी', glyph: 'अ' },
  { name: 'Bangla', native: 'বাংলা', glyph: 'অ' },
  { name: 'Tamil', native: 'தமிழ்', glyph: 'அ' },
  { name: 'Kannada', native: 'ಕನ್ನಡ', glyph: 'ಅ' },
  { name: 'Malayalam', native: 'മലയാളം', glyph: 'അ' },
  { name: 'Punjabi', native: 'ਪੰਜਾਬੀ', glyph: 'ੳ' },
  { name: 'Odia', native: 'ଓଡ଼ିଆ', glyph: 'ଅ' },
  { name: 'Gujarati', native: 'ગુજરાતી', glyph: 'અ' },
  { name: 'English', native: 'English', glyph: 'A' },
];

export function normalizeLang(lang: string): string {
  const clean = (lang || '').trim().toLowerCase();
  if (clean === 'bengali') return 'bangla';
  return clean;
}

export function normalizeLanguageList(input: unknown, max = 3): string[] {
  const raw = Array.isArray(input)
    ? input.map((x) => String(x || '').trim())
    : typeof input === 'string'
      ? input.split(',').map((x) => x.trim())
      : [];

  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item) continue;
    const norm = normalizeLang(item);
    if (seen.has(norm)) continue;
    seen.add(norm);
    const matched = JOD_LANGUAGES.find((l) => normalizeLang(l.name) === norm);
    out.push(matched ? matched.name : item);
    if (max > 0 && out.length >= max) break;
  }
  return out;
}

export function languagesOverlap(creatorLangs?: string[], listenerLangs?: string[]): boolean {
  const wanted = (listenerLangs || []).map(normalizeLang).filter(Boolean);
  if (wanted.length === 0) return true;
  const available = (creatorLangs || []).map(normalizeLang).filter(Boolean);
  if (available.length === 0) return false;
  return wanted.some((w) => available.includes(w));
}
