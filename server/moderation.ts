const WORDS = ['fuck', 'shit', 'cunt', 'bitch', 'asshole', 'nigger', 'nigga', 'faggot', 'retard', 'whore', 'slut'];
const RE = new RegExp(`\\b(${WORDS.join('|')})(\\w*)`, 'gi');

/** Keep the first letter, star the rest: "fuck" -> "f***". */
export function maskProfanity(text: string): string {
  return text.replace(RE, (m) => m[0] + '*'.repeat(m.length - 1));
}

export const POST_LIMIT = 5;
export const POST_WINDOW_MS = 10 * 60 * 1000;
export const HIDE_AT_REPORTS = 3;
export const IP_POST_LIMIT = 20;
