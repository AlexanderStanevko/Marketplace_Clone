import { maxSearchCharacters } from './catalog-policy';

const unicodeWhitespace = /\p{White_Space}+/gu;
const invalidCharacters = /[\p{Cc}\p{Cs}]/u;

export function normalizeSearch(raw: string): string | null {
  const query = raw.replace(unicodeWhitespace, ' ').replace(/^ | $/g, '');
  return invalidCharacters.test(query) || Array.from(query).length > maxSearchCharacters
    ? null
    : query;
}
