import { prisma } from "../prisma";

export type LoadedTaxonomy = {
  cats: Array<{ id:string; path:string; name:string; parentPath?:string|null; leaf:boolean }>;
  synonyms: Map<string, Array<{categoryId:string; weight:number}>>;
  banned: Map<string, Set<string>>;
  hints: Map<string, Array<{key:string; weight:number}>>; // categoryId -> hints
};

let cache: LoadedTaxonomy | null = null;

export async function loadTaxonomy(force=false): Promise<LoadedTaxonomy> {
  if (cache && !force) return cache;
  const [cats, syns, bans, hint] = await Promise.all([
    prisma.internalCategory.findMany(),
    prisma.synonym.findMany(),
    prisma.bannedTerm.findMany(),
    prisma.hintAttribute.findMany(),
  ]);
  const synonyms = new Map<string, Array<{categoryId:string; weight:number}>>();
  syns.forEach(s => {
    const arr = synonyms.get(s.term) ?? [];
    arr.push({ categoryId: s.internalCategoryId, weight: s.weight });
    synonyms.set(s.term, arr);
  });
  const banned = new Map<string, Set<string>>();
  bans.forEach(b => {
    const set = banned.get(b.term) ?? new Set<string>();
    set.add(b.internalCategoryId);
    banned.set(b.term, set);
  });
  const hints = new Map<string, Array<{key:string; weight:number}>>();
  hint.forEach(h => {
    const arr = hints.get(h.internalCategoryId) ?? [];
    arr.push({ key: h.key, weight: h.weight });
    hints.set(h.internalCategoryId, arr);
  });
  cache = { cats, synonyms, banned, hints };
  return cache!;
}
