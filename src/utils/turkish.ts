export function removeDiacritics(s: string): string {
  const map: Record<string, string> = { 'ç':'c','ğ':'g','ı':'i','ö':'o','ş':'s','ü':'u','Ç':'C','Ğ':'G','İ':'I','Ö':'O','Ş':'S','Ü':'U' };
  return s.replace(/[\u00C7\u011E\u0130\u00D6\u015E\u00DC\u00E7\u011F\u0131\u00F6\u015F\u00FC]/g, c => map[c] ?? c);
}
export function collapseSpaces(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}
