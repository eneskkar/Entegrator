import { prisma } from "../prisma";
import { collapseSpaces, removeDiacritics } from "../utils/turkish";

function norm(s:string){ return collapseSpaces(removeDiacritics(s.toLocaleLowerCase("tr-TR"))); }
function tokens(s:string){ return norm(s).split(/[>\s/|-]+/).filter(Boolean); }
function jaccard(a:Set<string>, b:Set<string>){ const i=[...a].filter(x=>b.has(x)).length; return i / (a.size + b.size - i || 1); }

export async function rebuildCategoryMap(channel: "trendyol" | "hepsiburada" | "n11" | "pttavm", minScore = 0.5) {
  const internals = await prisma.internalCategory.findMany({ select: { id:true, path:true, leaf:true } });
  const leaves = await prisma.channelCategory.findMany({ where: { channel, leaf: true }, select: { channelCategoryId:true, name:true, path:true } });

  // ön-hazırlık
  const internalTok = internals.map(i => ({ ...i, bag: new Set(tokens(i.path)) }));
  for (const leaf of leaves) {
    const bag = new Set(tokens(leaf.path || leaf.name));
    // en iyi internal'ı bul
    let best:any = null;
    for (const i of internalTok) {
      const score = jaccard(bag, i.bag);
      if (!best || score > best.score) best = { internalId: i.id, score, internalPath: i.path };
    }
    if (best && best.score >= minScore) {
      await prisma.categoryMap.upsert({
        where: { internalCategoryId_channel: { internalCategoryId: best.internalId, channel } } as any,
        update: { channelCategoryId: leaf.channelCategoryId },
        create: { internalCategoryId: best.internalId, channel, channelCategoryId: leaf.channelCategoryId }
      });
    }
  }
}
