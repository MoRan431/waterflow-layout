import type { ReactNode } from "react";

export interface ICardItem {
  id: number | string;
  width: number;
  height: number;
  bgColor?: string;
  [key: string]: unknown;
}

export interface IVirtualWaterFallProps<T extends ICardItem = ICardItem> {
  gap: number;
  column: number | ((availableWidth: number) => number);
  pageSize: number;
  request: (page: number, pageSize: number, signal: AbortSignal) => Promise<T[]>;
  renderItem?: (item: T, imageHeight: number) => ReactNode;
}
