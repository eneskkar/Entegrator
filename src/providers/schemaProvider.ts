export type ProviderCategory = {
  id: string; name: string; parentId?: string | null; leaf?: boolean;
};
export type ProviderAttribute = {
  attrId: string; name: string; required: boolean; type?: string; values?: Record<string,string>;
};

export interface ChannelSchemaProvider {
  channel: "trendyol" | "hepsiburada" | "n11" | "pttavm";
  fetchCategories(): Promise<ProviderCategory[]>;                       // düz liste (ağaç değil)
  fetchAttributes(categoryId: string): Promise<ProviderAttribute[]>;    // leaf’ler için
}
