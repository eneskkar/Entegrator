import { prisma } from "../src/prisma";

async function run() {
  const getId = async (path:string) => (await prisma.internalCategory.findUnique({ where:{ path } }))!.id;

  const mobilePath = "Elektronik>Telefon>Cep Telefonu";
  const protectorPath = "Elektronik>Telefon Aksesuarları>Ekran Koruyucu";

  // 1) Kanal kategori alanları (örnek)
  await prisma.channelCategoryAttribute.createMany({
    data: [
      // Cep Telefonu @Trendyol
      { channel:"trendyol", channelCategoryId:"TY-100001", channelAttrId:"BRAND", name:"Marka", required:true,  type:"select" },
      { channel:"trendyol", channelCategoryId:"TY-100001", channelAttrId:"COLOR", name:"Renk",  required:false, type:"select", valuesJson:{ "BLACK":"Siyah","WHITE":"Beyaz","BLUE":"Mavi","GRAY":"Gri" } },
      { channel:"trendyol", channelCategoryId:"TY-100001", channelAttrId:"STORAGE", name:"Depolama", required:false, type:"select" },

      // Ekran Koruyucu @Trendyol
      { channel:"trendyol", channelCategoryId:"TY-100010", channelAttrId:"COMPATIBLE_MODEL", name:"Uyumlu Model", required:true, type:"text" },
      { channel:"trendyol", channelCategoryId:"TY-100010", channelAttrId:"MATERIAL", name:"Malzeme", required:false, type:"select", valuesJson: { "GLASS":"Cam", "PET":"PET", "TPU":"TPU" } }
    ],
    skipDuplicates: true
  });

  // 2) AttributeAlias (ad eşleştirme)
  await prisma.attributeAlias.createMany({
    data: [
      { normalizedAttr:"brand", term:"marka" },
      { normalizedAttr:"color", term:"renk" },
      { normalizedAttr:"size",  term:"beden" },
      { normalizedAttr:"material", term:"malzeme" },
      { normalizedAttr:"compatibleModel", term:"uyumlu model" }
    ],
    skipDuplicates: true
  });

  // 3) AttributeMap (internal->normalizedAttr -> kanal attr id + value map)
  await prisma.attributeMap.upsert({
    where: { internalCategoryId_channel_normalizedAttr: { internalCategoryId: await getId(mobilePath), channel:"trendyol", normalizedAttr:"brand" } } as any,
    update: { channelAttrId:"BRAND" },
    create: { internalCategoryId: await getId(mobilePath), channel:"trendyol", normalizedAttr:"brand", channelAttrId:"BRAND" }
  });
  await prisma.attributeMap.upsert({
    where: { internalCategoryId_channel_normalizedAttr: { internalCategoryId: await getId(mobilePath), channel:"trendyol", normalizedAttr:"color" } } as any,
    update: { channelAttrId:"COLOR", valueMap: { "BLUE":"BLUE","BLACK":"BLACK","WHITE":"WHITE","GRAY":"GRAY" } },
    create: { internalCategoryId: await getId(mobilePath), channel:"trendyol", normalizedAttr:"color", channelAttrId:"COLOR", valueMap: { "BLUE":"BLUE","BLACK":"BLACK","WHITE":"WHITE","GRAY":"GRAY" } }
  });

  await prisma.attributeMap.upsert({
    where: { internalCategoryId_channel_normalizedAttr: { internalCategoryId: await getId(protectorPath), channel:"trendyol", normalizedAttr:"compatibleModel" } } as any,
    update: { channelAttrId:"COMPATIBLE_MODEL" },
    create: { internalCategoryId: await getId(protectorPath), channel:"trendyol", normalizedAttr:"compatibleModel", channelAttrId:"COMPATIBLE_MODEL" }
  });
  await prisma.attributeMap.upsert({
    where: { internalCategoryId_channel_normalizedAttr: { internalCategoryId: await getId(protectorPath), channel:"trendyol", normalizedAttr:"material" } } as any,
    update: { channelAttrId:"MATERIAL", valueMap: { "cam":"GLASS","tpu":"TPU","pet":"PET" } },
    create: { internalCategoryId: await getId(protectorPath), channel:"trendyol", normalizedAttr:"material", channelAttrId:"MATERIAL", valueMap: { "cam":"GLASS","tpu":"TPU","pet":"PET" } }
  });

  // Kanal kategori alanları var mı? (TY-100001 için 2-3 satır bekleriz)
  await prisma.channelCategoryAttribute.findMany({ where:{ channel:"trendyol", channelCategoryId:"TY-100001" } });

  // Cep Telefonu için color eşlemesi var mı?
  const ic = await prisma.internalCategory.findUnique({ where:{ path:"Elektronik>Telefon>Cep Telefonu" }});
  await prisma.attributeMap.findMany({ where:{ internalCategoryId: ic!.id, channel:"trendyol" } });

  // Alias "renk" var mı?
  await prisma.attributeAlias.findMany({ where:{ term:"renk" }});

  // AttributeAlias
  await prisma.attributeAlias.upsert({
    where:{ term:"renk" }, update:{ normalizedAttr:"color" },
    create:{ term:"renk", normalizedAttr:"color" }
  });

  // AttributeMap (Cep Telefonu için color)
  await prisma.attributeMap.upsert({
    where:{ internalCategoryId_channel_normalizedAttr:{ internalCategoryId: ic!.id, channel:"trendyol", normalizedAttr:"color" } } as any,
    update:{ channelAttrId:"COLOR", valueMap:{ BLUE:"BLUE", BLACK:"BLACK", WHITE:"WHITE", GRAY:"GRAY" } },
    create:{ internalCategoryId: ic!.id, channel:"trendyol", normalizedAttr:"color", channelAttrId:"COLOR",
            valueMap:{ BLUE:"BLUE", BLACK:"BLACK", WHITE:"WHITE", GRAY:"GRAY" } }
  });

  console.log("Channel attrs & AttributeMap seed OK");
}
run().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});
