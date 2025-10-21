import type { ChannelAdapter, MapCategoryResult } from "./types";
import { resolveChannelCategoryId } from "../mapping/categoryMapResolver";
import { resolveChannelAttributes } from "../mapping/attributeResolver";

function wait(ms:number){ return new Promise(r=>setTimeout(r,ms)); }

function hashToRange(key:string, min:number, max:number){
  let h=0; for(const c of key) h=(h*31 + c.charCodeAt(0))|0;
  const r = Math.abs(h % (max-min+1)) + min;
  return r;
}

export const HepsiburadaAdapter: ChannelAdapter = {
  channel: "hepsiburada",
  async health() { return { ok: true, info: { name: "Hepsiburada", mode: "dev" } }; },
  async mapCategory(internalPath: string): Promise<MapCategoryResult> {
    const { channelCategoryId, source } = await resolveChannelCategoryId(internalPath, "hepsiburada");
    return { channel: "hepsiburada", channelCategoryId, source };
  },
  async preparePayload({ internalPath, channelCategoryId, product }) {
    // Attribute eşleme
    const { attributes, errors, requiredCount, coveredCount } =
      await resolveChannelAttributes({
        internalPath,
        channel: "hepsiburada",
        channelCategoryId,
        product
      });

    // Burada gerçek ürün body’sini (title, description, images, variants vs.) oluşturacağız.
    // Şimdilik minimal demo:
    const body = {
      categoryId: channelCategoryId,
      attributes,
      meta: { requiredCount, coveredCount }
    };
    return { body, errors };
  },
  async publish(body:any){ 
    return { remoteProductId: `${this.channel}-P-DEV`, remoteOfferId: `${this.channel}-O-DEV`}; 
  },
  async fetchStatus({ remoteProductId, remoteOfferId }){
    // Mock: deterministik bir “durum/stock/price” üret
    const key = (remoteOfferId || remoteProductId || "TY-DEV");
    const stock = hashToRange(key, 0, 50);
    const price = hashToRange(key, 1000, 3999);
    const exists = true;
    const status = stock === 0 ? "PASSIVE" : "ACTIVE";
    return { exists, status, stock, price, raw: { key } };
  }

};
