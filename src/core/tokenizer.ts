const STOP = new Set(["ve","ile","icin","için","icin","ile","-lik","-lık","-ci","-cı"]);
export function tokenizeCategory(norm: string): string[] {
  // "elektronik > telefon ekran koruyucu" → ["elektronik","telefon","ekran","koruyucu"]
  return norm
    .split(">")
    .flatMap(p => p.split(/\s+/))
    .map(t => t.trim())
    .filter(t => t && !STOP.has(t));
}

export function makeNgrams(tokens: string[], nMax = 3): string[] {
  const grams: string[] = [];
  for (let n = 2; n <= nMax; n++) {
    for (let i = 0; i + n <= tokens.length; i++) {
      grams.push(tokens.slice(i, i + n).join(" "));
    }
  }
  return grams;
}
