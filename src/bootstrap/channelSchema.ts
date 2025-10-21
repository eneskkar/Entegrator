import { prisma } from "../prisma";
import { ChannelSchemaProvider } from "../providers/schemaProvider";

// a) Kategori ağacını cache'e yaz + path hesapla
export async function upsertChannelCategories(provider: ChannelSchemaProvider) {
  const list = await provider.fetchCategories();
  const byId = new Map(list.map(c => [c.id, c]));
  // path hesapla
  const cache = new Map<string,string>();
  const pathOf = (id: string): string => {
    if (cache.has(id)) return cache.get(id)!;
    const n = byId.get(id)!;
    if (!n.parentId) return n.name;
    const p = pathOf(n.parentId);
    const path = `${p}>${n.name}`;
    cache.set(id, path);
    return path;
  };

  for (const c of list) {
    await prisma.channelCategory.upsert({
      where: { channel_channelCategoryId: { channel: provider.channel, channelCategoryId: c.id } } as any,
      update: { name: c.name, parentId: c.parentId ?? null, leaf: !!c.leaf, path: pathOf(c.id), syncedAt: new Date() },
      create: { channel: provider.channel, channelCategoryId: c.id, name: c.name, parentId: c.parentId ?? null, leaf: !!c.leaf, path: pathOf(c.id) }
    });
  }
}

// b) Leaf kategoriler için attribute’ları doldur
export async function upsertCategoryAttributes(provider: ChannelSchemaProvider) {
  const cats = await prisma.channelCategory.findMany({ where: { channel: provider.channel, leaf: true } });
  for (const cat of cats) {
    const attrs = await provider.fetchAttributes(cat.channelCategoryId);
    for (const a of attrs) {
      await prisma.channelCategoryAttribute.upsert({
        where: { channel_channelCategoryId_channelAttrId: { channel: provider.channel, channelCategoryId: cat.channelCategoryId, channelAttrId: a.attrId } } as any,
        update: { name: a.name, required: a.required, type: a.type ?? null, valuesJson: a.values ?? null, updatedAt: new Date() },
        create: { channel: provider.channel, channelCategoryId: cat.channelCategoryId, channelAttrId: a.attrId, name: a.name, required: a.required, type: a.type ?? null, valuesJson: a.values ?? null }
      });
    }
  }
}
