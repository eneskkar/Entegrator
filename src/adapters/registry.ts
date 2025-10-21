// src/adapters/registry.ts
import type { Channel, ChannelAdapter } from "./types";
import { TrendyolAdapter } from "./trendyol";
import { HepsiburadaAdapter } from "./hepsiburada";
import { N11Adapter } from "./n11";
import { PttAvmAdapter } from "./pttavm";

const registry: Record<Channel, ChannelAdapter> = {
  trendyol: TrendyolAdapter,
  hepsiburada: HepsiburadaAdapter,
  n11: N11Adapter,
  pttavm: PttAvmAdapter,
};

export function getAdapter(channel: Channel): ChannelAdapter {
  const a = registry[channel];
  if (!a) throw new Error(`Adapter not found for channel=${channel}`);
  return a;
}
export function listAdapters(): ChannelAdapter[] {
  return Object.values(registry);
}
