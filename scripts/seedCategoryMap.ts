import { prisma } from "../src/prisma";

async function run() {
  const getId = async (path: string) => {
    const c = await prisma.internalCategory.findUnique({ where: { path } });
    if (!c) throw new Error("InternalCategory not found: " + path);
    return c.id;
  };
  const paths = {
    mobile: "Elektronik>Telefon>Cep Telefonu",
    protector: "Elektronik>Telefon Aksesuarları>Ekran Koruyucu",
    tshirt: "Giyim>Kadın>Tişört",
  };

  const mobileId = await getId(paths.mobile);
  const protectorId = await getId(paths.protector);
  const tshirtId = await getId(paths.tshirt);

  const add = async (internalCategoryId: string, channel: string, channelCategoryId: string) =>
    prisma.categoryMap.upsert({
      where: { internalCategoryId_channel: { internalCategoryId, channel } } as any,
      update: { channelCategoryId },
      create: { internalCategoryId, channel, channelCategoryId }
    });

  // ÖRNEK: uydurma kanal ID'leri (gerçekte API'den çekeceğiz)
  await add(mobileId, "trendyol",    "TY-100001");
  await add(mobileId, "hepsiburada", "HB-200001");
  await add(mobileId, "n11",         "N11-300001");
  await add(mobileId, "pttavm",      "PTT-400001");

  await add(protectorId, "trendyol",    "TY-100010");
  await add(protectorId, "hepsiburada", "HB-200010");
  await add(protectorId, "n11",         "N11-300010");
  await add(protectorId, "pttavm",      "PTT-400010");

  await add(tshirtId, "trendyol",    "TY-100100");
  await add(tshirtId, "hepsiburada", "HB-200100");
  await add(tshirtId, "n11",         "N11-300100");
  await add(tshirtId, "pttavm",      "PTT-400100");

  console.log("CategoryMap seed OK");
}
run().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});
