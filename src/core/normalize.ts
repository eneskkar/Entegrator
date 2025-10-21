import { removeDiacritics, collapseSpaces } from "../utils/turkish";

export function normalizeCategory(raw: string): string {
  const s1 = (raw ?? "").trim().toLocaleLowerCase("tr-TR");
  const s2 = removeDiacritics(s1);
  const s3 = s2.replace(/[^\p{L}\p{N}\s>]+/gu, " "); // noktalama temizle
  return collapseSpaces(s3);
}
