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
