import { DomainError } from '@/domain/errors';

export const PURPOSE_LIMIT = 3;
export const PURPOSE_NAME_MAX = 40;
export const PORTRAIT_MAX = 140;

/** Error codes match the `purpose.validation.*` copy keys. */
export function validatePurposeName(
  raw: string,
  existing: readonly { id: string; name: string }[],
  editingId: string | null = null,
): string {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (name.length === 0) {
    throw new DomainError('required');
  }
  if (name.length > PURPOSE_NAME_MAX) {
    throw new DomainError('tooLong');
  }
  const others = existing.filter((purpose) => purpose.id !== editingId);
  if (others.some((purpose) => purpose.name.toLowerCase() === name.toLowerCase())) {
    throw new DomainError('duplicate');
  }
  if (editingId === null && others.length >= PURPOSE_LIMIT) {
    throw new DomainError('limit');
  }
  return name;
}

export function validatePortrait(raw: string): string {
  const text = raw.trim().replace(/\s+/g, ' ');
  if (text.length === 0) {
    throw new DomainError('required');
  }
  if (text.length > PORTRAIT_MAX) {
    throw new DomainError('tooLong');
  }
  return text;
}
