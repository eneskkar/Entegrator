// src/adapters/types.ts
export type MappedVariant = {
  sku: string;
  barcode?: string;
  price: number;
  stock: number;
  currency?: string;          // default TRY
  attrs?: Record<string, any>;
};

export type MappedProduct = {
  name: string;
  brand?: string;
  variants: MappedVariant[];
};

export type Channel = "trendyol" | "hepsiburada" | "n11" | "pttavm";

export type MapCategoryResult = {
  channel: Channel;
  channelCategoryId: string;     // leaf id
  source: "map" | "fallback";    // CategoryMap'ten mi, yoksa en yakın eş'ten mi?
};

export interface ChannelAdapter {
  channel: Channel;
  health(): Promise<{ ok: boolean; info?: any }>;
  mapCategory(internalPath: string): Promise<MapCategoryResult>;
  preparePayload?(args: { internalPath: string; channelCategoryId: string; product: any }): Promise<{ body: any; errors: string[] }>;
  publish?(body: any): Promise<{ remoteProductId?: string; remoteOfferId?: string }>;
  pricePayload?(args:{ remoteOfferId?:string, remoteProductId?:string, price:number, currency:string }): any
  stockPayload?(args:{ remoteOfferId?:string, remoteProductId?:string, stock:number }): any
  pushPrice?(body:any): Promise<{ ok:boolean }>
  pushStock?(body:any): Promise<{ ok:boolean }>
  /** Reconcile: uzaktaki ürün/teklif durumu (mock ya da gerçek) */
  fetchStatus?(args: { remoteProductId?: string; remoteOfferId?: string }): Promise<{
    exists: boolean;
    status?: "ACTIVE" | "PASSIVE" | "DELETED";
    price?: number;
    stock?: number;
    raw?: any;
  }>;
}
