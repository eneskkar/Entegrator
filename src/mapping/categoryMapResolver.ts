import { prisma } from "../prisma";
import type { Channel } from "../adapters/types";

export async function getInternalCategoryIdByPath(path: string) {
  const cat = await prisma.internalCategory.findUnique({ where: { path } });
  if (!cat) throw new Error(`InternalCategory not found for path: ${path}`);
  return cat.id;
}

/** CategoryMap üzerinden kanal leaf id'sini döndürür */
export async function resolveChannelCategoryId(
  internalPath: string,
  channel: Channel
): Promise<{ channelCategoryId: string; source: "map" | "fallback" }> {
  const internalCategoryId = await getInternalCategoryIdByPath(internalPath);

  // 1) Doğrudan eşleşme varsa
  const cm = await prisma.categoryMap.findUnique({
    where: { internalCategoryId_channel: { internalCategoryId, channel } } as any
  });
  if (cm) return { channelCategoryId: cm.channelCategoryId, source: "map" };

  // 2) Basit fallback: iç path'in en yakın üst dalına bak
  // (Not: Gerçekte bootstrap job'ı ile dolduracağız. Şimdilik güvenli fallback.)
  const segments = internalPath.split(">");
  for (let i = segments.length - 1; i >= 1; i--) {
    const parentPath = segments.slice(0, i).join(">");
    const parent = await prisma.internalCategory.findUnique({ where: { path: parentPath } });
    if (!parent) continue;

    const parentMap = await prisma.categoryMap.findUnique({
      where: { internalCategoryId_channel: { internalCategoryId: parent.id, channel } } as any
    });
    if (parentMap) {
      return { channelCategoryId: parentMap.channelCategoryId, source: "fallback" };
    }
  }

  throw new Error(`No CategoryMap for ${channel} (path=${internalPath})`);
}
