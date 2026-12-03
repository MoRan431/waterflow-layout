import type { ICardItem } from "./type";

export interface CardSize {
  width: number;
  height: number;
}

interface PositionedCard<T> {
  item: T;
  index: number;
  x: number;
  y: number;
  bottom: number;
  imageHeight: number;
}

export function layoutCards<T extends ICardItem>(
  items: readonly T[],
  cardWidth: number,
  columns: number,
  gap: number,
  sizes: ReadonlyMap<ICardItem["id"], CardSize>,
) {
  const byColumn = Array.from({ length: columns }, () => [] as PositionedCard<T>[]);
  const bottoms = Array<number>(columns).fill(0);

  items.forEach((item, index) => {
    const column = bottoms.indexOf(Math.min(...bottoms));
    const cards = byColumn[column];
    const x = column * (cardWidth + gap);
    const y = cards.length ? bottoms[column] + gap : 0;
    const ratio = item.height / item.width;
    const imageHeight = Math.max(1, Math.floor(
      cardWidth * (Number.isFinite(ratio) && ratio > 0 ? ratio : 1),
    ));
    const size = sizes.get(item.id);
    const height = size?.width === cardWidth ? size.height : imageHeight;
    const bottom = y + height;
    cards.push({ item, index, x, y, bottom, imageHeight });
    bottoms[column] = bottom;
  });

  return { byColumn, height: Math.max(...bottoms), shortest: Math.min(...bottoms) };
}

export function visibleCardsInRange<T>(
  byColumn: readonly PositionedCard<T>[][],
  top: number,
  bottom: number,
) {
  const visible: PositionedCard<T>[] = [];
  if (bottom <= top) return visible;

  for (const cards of byColumn) {
    // 同列卡片不重叠，底边递增。找到第一张底边超过视口顶部的卡片。
    let lo = 0;
    let hi = cards.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (cards[mid].bottom <= top) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < cards.length && cards[i].y < bottom; i++) {
      visible.push(cards[i]);
    }
  }

  // 保持数据源的阅读顺序，仅对本次挂载的卡片排序。
  return visible.sort((a, b) => a.index - b.index);
}
