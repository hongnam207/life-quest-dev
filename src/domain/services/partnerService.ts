import { CHARACTER_CLASS_IDS, type CharacterClassId, type QuestCategory } from '@/domain/types';

export const PARTNER_SITUATIONS = [
  'due24h',
  'due6h',
  'overdue',
  'onTime',
  'late',
  'weekGood',
  'milestone',
  'purposeDue',
  'purposeLate',
] as const;
export type PartnerSituation = (typeof PARTNER_SITUATIONS)[number];

export type PartnerPersona = CharacterClassId | 'default';
/** Legacy ids (rogue, cleric) and a missing class use the default voice. */
export function partnerPersona(classId: string | null): PartnerPersona {
  const known = CHARACTER_CLASS_IDS.find((id) => id === classId);
  return known ?? 'default';
}

export type PartnerLanguage = 'vi' | 'en';

export const PARTNER_LINE_MAX = 90;
const ALLOWED_PLACEHOLDERS = new Set(['name', 'quest', 'purpose']);

/** Everything the model may see. No name, quest title, purpose text or portrait. */
export interface PartnerRequest {
  persona: PartnerPersona;
  situation: PartnerSituation;
  language: PartnerLanguage;
  hoursLeft: number | null;
  category: QuestCategory | null;
  done: number | null;
  total: number | null;
  floor: number | null;
  hasPurpose: boolean;
}

export function buildPartnerRequest(input: {
  persona: PartnerPersona;
  situation: PartnerSituation;
  language: PartnerLanguage;
  hoursLeft?: number;
  category?: QuestCategory;
  done?: number;
  total?: number;
  floor?: number;
  hasPurpose?: boolean;
}): PartnerRequest {
  return {
    persona: input.persona,
    situation: input.situation,
    language: input.language,
    hoursLeft: input.hoursLeft === undefined ? null : Math.max(0, Math.round(input.hoursLeft)),
    category: input.category ?? null,
    done: input.done ?? null,
    total: input.total ?? null,
    floor: input.floor ?? null,
    hasPurpose: input.hasPurpose ?? false,
  };
}

/** Locale key of the static line used when the model is unavailable. */
export function partnerFallbackKey(persona: PartnerPersona, situation: PartnerSituation): string {
  return `partner.${persona}.${situation}`;
}

/** A purpose situation without a purpose falls back to the plain situation. */
export function resolveSituation(situation: PartnerSituation, hasPurpose: boolean): PartnerSituation {
  if (hasPurpose) {
    return situation === 'due6h' ? 'purposeDue' : situation === 'late' ? 'purposeLate' : situation;
  }
  return situation === 'purposeDue' ? 'due6h' : situation === 'purposeLate' ? 'late' : situation;
}

const letter = '\\p{L}';
function word(value: string): RegExp {
  return new RegExp(`(?<!${letter})${value}(?!${letter})`, 'iu');
}

const FORBIDDEN: readonly RegExp[] = [
  // Vietnamese
  word('thất bại'),
  word('lười'),
  word('đáng lẽ'),
  word('tệ'),
  word('phạt'),
  word('vàng'),
  word('tiền'),
  // English
  word('fail(?:s|ed|ure)?'),
  word('lazy'),
  word('should have'),
  word('terrible'),
  word('punish(?:ed|ment)?'),
  word('gold'),
  word('money'),
];

/** Returns the cleaned line, or null when the static fallback must be used. Rules: docs/de01/COPY-DE01.md §3. */
export function moderatePartnerLine(raw: string): string | null {
  const line = raw.trim().replace(/^["“”]+|["“”]+$/g, '').trim();
  if (line.length === 0 || line.length > PARTNER_LINE_MAX) {
    return null;
  }
  if (/[\r\n]/.test(line) || /https?:|www\./i.test(line) || /\p{Extended_Pictographic}/u.test(line)) {
    return null;
  }
  if (FORBIDDEN.some((pattern) => pattern.test(line))) {
    return null;
  }
  for (const match of line.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)) {
    if (!ALLOWED_PLACEHOLDERS.has(match[1] ?? '')) {
      return null;
    }
  }
  if (/\{\{|\}\}/.test(line.replace(/\{\{\s*(name|quest|purpose)\s*\}\}/g, ''))) {
    return null;
  }
  return line;
}

export function fillPartnerLine(line: string, values: Record<string, string | number>): string {
  return line.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, key: string) => {
    const value = values[key];
    return value === undefined ? whole : String(value);
  });
}

/** Experiment cohort from the account id. shortcut: hash parity, fine for a small pilot. */
export function experimentCohort(userId: string): 'control' | 'feature' {
  let hash = 0;
  for (const char of userId) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash % 2 === 0 ? 'feature' : 'control';
}
