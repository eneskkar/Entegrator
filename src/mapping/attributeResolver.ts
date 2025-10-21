import { prisma } from "../prisma";
import { normalizeAttrName, normalizeAttrValue } from "../core/attrNormalize";

/**
 * product.attributes/variants içindeki ad-değerleri, AttributeAlias + AttributeMap + valueMap'e göre kanala çevirir.
 * Girdi minimal: { attributes:[{name,key,value}], variants:[{attributes:[...] }] }
 */
export async function resolveChannelAttributes(args: {
  internalPath: string;
  channel: string;
  channelCategoryId: string;
  product: { attributes?: any[]; variants?: any[] };
}) {
  const { internalPath, channel, channelCategoryId, product } = args;
  const internal = await prisma.internalCategory.findUnique({ where: { path: internalPath } });
  if (!internal) throw new Error("Internal not found");

  // 1) Kanalın bu kategoride istediği alanları ve zorunluları çek
  const channelAttrs = await prisma.channelCategoryAttribute.findMany({
    where: { channel, channelCategoryId }
  });

  // 2) AttributeAlias ile gelen adları normalize et (örn: "Renk"/"Color" => "color")
  // Basit eşleme: AttributeAlias.term eşleşirse normalizedAttr elde et
  const aliases = await prisma.attributeAlias.findMany({});
  const aliasMap = new Map<string,string>(); // term -> normalizedAttr
  aliases.forEach(a => aliasMap.set(a.term, a.normalizedAttr));

  // Üründeki düz alanlar
  const flatAttrs = (product.attributes || []).map(a => ({
    rawName: (a.name ?? a.key ?? "").toString(),
    rawValue: (a.value ?? "").toString()
  }));

  function toNormalizedKey(rawName: string): string {
    const n = normalizeAttrName(rawName);
    // alias eşleşmesi
    for (const [term, norm] of aliasMap) {
      if (n.includes(term)) return norm;
    }
    // fallback: bazı defaultlar
    if (/\brenk|color\b/.test(n)) return "color";
    if (/\bbeden|size|numara\b/.test(n)) return "size";
    if (/\bmarka|brand\b/.test(n)) return "brand";
    if (/\bmalzeme|material|fabric\b/.test(n)) return "material";
    return n; // olduğu gibi
  }

  // 3) InternalCategory + channel için AttributeMap (hangi normalizedAttr -> channelAttrId)
  const maps = await prisma.attributeMap.findMany({
    where: { internalCategoryId: internal.id, channel }
  });
  const mapByNorm = new Map<string, {channelAttrId:string, valueMap:any}>();
  maps.forEach(m => mapByNorm.set(m.normalizedAttr, { channelAttrId: m.channelAttrId, valueMap: m.valueMap || {} }));

  // 4) Eşleme döngüsü
  const out: Array<{ channelAttrId:string; value:any }> = [];
  const errors: string[] = [];
  const covered = new Set<string>();

  for (const { rawName, rawValue } of flatAttrs) {
    const normalizedKey = toNormalizedKey(rawName);
    const mapping = mapByNorm.get(normalizedKey);
    if (!mapping) continue; // bu attribute bizim için kritik değilse geç

    let value = normalizeAttrValue(normalizedKey, rawValue);
    // valueMap: "mavi" -> "COLOR_BLUE" gibi
    if (mapping.valueMap && typeof mapping.valueMap === "object") {
      const hit = mapping.valueMap[value] ?? mapping.valueMap[value.toLowerCase?.()];
      if (hit) value = hit;
    }
    out.push({ channelAttrId: mapping.channelAttrId, value });
    covered.add(normalizedKey);
  }

  // 5) Zorunlu alan kontrolü
  for (const ca of channelAttrs.filter(c => c.required)) {
    const has = out.some(o => o.channelAttrId === ca.channelAttrId);
    if (!has) errors.push(`Missing required attribute: ${ca.name} (${ca.channelAttrId})`);
  }

  return { attributes: out, errors, requiredCount: channelAttrs.filter(x=>x.required).length, coveredCount: covered.size };
}
