// scripts/seedInternalTaxonomy.ts
import { prisma } from "../src/prisma";

async function run() {
  // 1) Cep Telefonu
  const mobile = await prisma.internalCategory.upsert({
    where: { path: "Elektronik>Telefon>Cep Telefonu" },
    create: { path: "Elektronik>Telefon>Cep Telefonu", name: "Cep Telefonu", parentPath: "Elektronik>Telefon", leaf: true },
    update: {},
  });
  await prisma.synonym.createMany({
    data: [
      { term: "telefon", internalCategoryId: mobile.id },
      { term: "akıllı telefon", internalCategoryId: mobile.id },
      { term: "smartphone", internalCategoryId: mobile.id },
      { term: "gsm cihazı", internalCategoryId: mobile.id },
    ],
    skipDuplicates: true
  });
  await prisma.hintAttribute.createMany({
    data: [
      { key: "imei", internalCategoryId: mobile.id },
      { key: "ram", internalCategoryId: mobile.id },
      { key: "storage", internalCategoryId: mobile.id },
      { key: "screen", internalCategoryId: mobile.id },
    ],
    skipDuplicates: true
  });

  // 2) Ekran Koruyucu
  const protector = await prisma.internalCategory.upsert({
    where: { path: "Elektronik>Telefon Aksesuarları>Ekran Koruyucu" },
    create: { path: "Elektronik>Telefon Aksesuarları>Ekran Koruyucu", name: "Ekran Koruyucu", parentPath: "Elektronik>Telefon Aksesuarları", leaf: true },
    update: {},
  });
  await prisma.synonym.createMany({
    data: [
      { term: "ekran koruyucu", internalCategoryId: protector.id },
      { term: "koruma camı", internalCategoryId: protector.id },
      { term: "kırılmaz cam", internalCategoryId: protector.id },
      { term: "cam film", internalCategoryId: protector.id },
      { term: "ekran", internalCategoryId: protector.id, weight: 15 },
      { term: "koruyucu", internalCategoryId: protector.id, weight: 15 },
      { term: "cam", internalCategoryId: protector.id, weight: 10 },
      { term: "film", internalCategoryId: protector.id, weight: 10 },
    ],
    skipDuplicates: true
  });
  await prisma.bannedTerm.createMany({
    data: [
      { term: "telefon", internalCategoryId: protector.id } // tek "telefon" geldiğinde yanlışlıkla buraya düşmesin
    ],
    skipDuplicates: true
  });

  // 3) Kadın Tişört
  const tshirt = await prisma.internalCategory.upsert({
    where: { path: "Giyim>Kadın>Tişört" },
    create: { path: "Giyim>Kadın>Tişört", name: "Tişört", parentPath: "Giyim>Kadın", leaf: true },
    update: {},
  });
  await prisma.synonym.createMany({
    data: [
      { term: "kadin tisort", internalCategoryId: tshirt.id },
      { term: "kadın tişört", internalCategoryId: tshirt.id },
      { term: "t-shirt", internalCategoryId: tshirt.id },
    ],
    skipDuplicates: true
  });
  await prisma.hintAttribute.createMany({
    data: [
      { key: "size", internalCategoryId: tshirt.id },
      { key: "color", internalCategoryId: tshirt.id },
      { key: "material", internalCategoryId: tshirt.id },
    ],
    skipDuplicates: true
  });

  console.log("Seed OK");
}

run().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
