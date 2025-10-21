import { matchInternalCategory } from "../core/matcher";
import { prisma } from "../prisma";
import type { Channel } from "../adapters/types";

export async function resolveInternalCategory(
  tenantId: string,
  xmlCategory: string,
  productHints?: Record<string, any>
) {
  const { normalized, internalPath, score, confidence } = await matchInternalCategory(xmlCategory, productHints);

  await prisma.autoMappingLog.create({
    data: {
      tenantId,
      xmlCategory,
      normalized,
      decidedPath: internalPath || "",
      score: Math.max(0, score),
      confidence
    }
  });

  return { internalPath, score, confidence, normalized };
}
