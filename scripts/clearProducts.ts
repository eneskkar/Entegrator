// scripts/clearProducts.ts
import { prisma } from "../src/prisma";

async function main() {
  await prisma.productVariant.deleteMany({});
  await prisma.product.deleteMany({});
  console.log("✅ Product ve ProductVariant içi temizlendi");
}

main()
  .catch(e => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
