import { prisma } from "../prisma";

export type BasePrice = { cost?: number, list?: number };  // istediğini gönder
export async function computePrice(opts:{
  tenantId:string, channel:string, internalPath?:string, base: BasePrice
}) {
  // kural seçimi: kategoriye özel varsa onu, yoksa kanal geneli
  const category = opts.internalPath
    ? await prisma.internalCategory.findUnique({ where:{ path: opts.internalPath } })
    : null;

  const rule = await prisma.repricingRule.findFirst({
    where:{
      tenantId: opts.tenantId,
      channel: opts.channel,
      OR: [{ internalCategoryId: category?.id ?? undefined }, { internalCategoryId: null }]
    },
    orderBy:[{ internalCategoryId:"desc" }] // kategori kuralı > genel kural
  });

  const marginPct  = rule?.marginPct  ?? 15;
  const roundStep  = rule?.roundStep  ?? 0.01;
  const minPrice   = rule?.minPrice   ?? 0;
  const maxPrice   = rule?.maxPrice   ?? Number.MAX_SAFE_INTEGER;

  const base = Number(opts.base.list ?? opts.base.cost ?? 0);
  let price = base * (1 + marginPct/100);

  // yuvarlama
  price = Math.round(price / roundStep) * roundStep;
  price = Math.max(minPrice, Math.min(maxPrice, price));

  return { price, ruleUsed: { marginPct, roundStep, minPrice, maxPrice } };
}
