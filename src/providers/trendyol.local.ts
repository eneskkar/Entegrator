import fs from "fs/promises";
import path from "path";
import { ChannelSchemaProvider, ProviderCategory, ProviderAttribute } from "./schemaProvider";

export class TrendyolLocalSchema implements ChannelSchemaProvider {
  channel = "trendyol" as const;
  constructor(private file = path.join(process.cwd(), "data", "trendyol.schema.json")) {}
  async fetchCategories(): Promise<ProviderCategory[]> {
    const json = JSON.parse(await fs.readFile(this.file, "utf8"));
    return json.categories as ProviderCategory[];
  }
  async fetchAttributes(categoryId: string): Promise<ProviderAttribute[]> {
    const json = JSON.parse(await fs.readFile(this.file, "utf8"));
    return (json.attributes?.[categoryId] || []) as ProviderAttribute[];
  }
}
