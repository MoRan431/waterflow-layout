import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import rafThrottle from "raf-throttle";
import { layoutCards, visibleCardsInRange, type CardSize } from "./layout";
import type { ICardItem, IVirtualWaterFallProps } from "./type";
import "./styles/index.scss";

type CardId = ICardItem["id"];

interface WaterfallItemProps {
  id: CardId;
  x: number;
  y: number;
  width: number;
  onMeasure: (id: CardId, size: CardSize) => void;
  children: ReactNode;
}

function WaterfallItem({
  id, x, y, width, onMeasure, children,
}: WaterfallItemProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current!;
    // 用排版时分配的列宽标记测量结果，避免浏览器缩放的小数误差使缓存失效。
    onMeasure(id, { width, height: element.offsetHeight });
    const observer = new ResizeObserver(([entry]) => {
      const height = entry.borderBoxSize?.[0]?.blockSize ?? element.offsetHeight;
      onMeasure(id, { width, height });
    });
    observer.observe(element, { box: "border-box" });
    return () => observer.disconnect();
  }, [id, width, onMeasure]);

  return (
    <div
      ref={ref}
      className="fs-virtual-waterfall-item"
      style={{ width, transform: `translate(${x}px, ${y}px)` }}
    >
      {children}
    </div>
  );
}

export function FsVirtualWaterfall<T extends ICardItem>({
  column, pageSize, request, gap, renderItem,
}: IVirtualWaterFallProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0, top: 0 });
  const [feed, setFeed] = useState({
    items: [] as T[],
    page: 1,
    finished: false,
    failed: false,
  });
  const pendingRequest = useRef<AbortController | null>(null);
  const [sizes, setSizes] = useState(() => new Map<CardId, CardSize>());

  useLayoutEffect(() => {
    const container = containerRef.current!;
    const readViewport = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      const top = container.scrollTop;
      setViewport((prev) =>
        prev.width === width && prev.height === height && prev.top === top
          ? prev
          : { width, height, top },
      );
    };

    const observer = new ResizeObserver(readViewport);
    observer.observe(container);
    const onScroll = rafThrottle(readViewport);
    container.addEventListener("scroll", onScroll, { passive: true });
    readViewport();
    return () => {
      observer.disconnect();
      container.removeEventListener("scroll", onScroll);
      onScroll.cancel();
    };
  }, []);

  const onMeasure = useCallback((id: CardId, size: CardSize) => {
    setSizes((prev) => {
      const last = prev.get(id);
      if (last?.width === size.width && last.height === size.height) return prev;
      return new Map(prev).set(id, size);
    });
  }, []);

  const columnCount = typeof column === "function" ? column(viewport.width) : column;
  const columns = Math.max(1, Math.floor(columnCount));
  const cardWidth = Math.max(
    0,
    (viewport.width - (columns - 1) * gap) / columns,
  );
  const layout = useMemo(
    () => layoutCards(feed.items, cardWidth, columns, gap, sizes),
    [feed.items, cardWidth, columns, gap, sizes],
  );

  const viewBottom = viewport.top + viewport.height;
  const needsPage = cardWidth > 0 && viewport.height > 0 && viewBottom >= layout.shortest;
  const { page, finished, failed } = feed;

  useEffect(() => () => {
    pendingRequest.current?.abort();
    pendingRequest.current = null;
  }, []);

  useEffect(() => {
    if (!needsPage || finished || failed || pendingRequest.current) return;
    const controller = new AbortController();
    pendingRequest.current = controller;
    async function loadPage() {
      try {
        const items = await request(page, pageSize, controller.signal);
        if (controller.signal.aborted) return;
        setFeed((prev) =>
          items.length
            ? { ...prev, items: [...prev.items, ...items], page: page + 1 }
            : { ...prev, finished: true },
        );
      } catch {
        if (!controller.signal.aborted) {
          setFeed((prev) => ({ ...prev, failed: true }));
        }
      } finally {
        if (pendingRequest.current === controller) pendingRequest.current = null;
      }
    }
    void loadPage();
  }, [needsPage, finished, failed, page, pageSize, request]);

  const visibleCards = visibleCardsInRange(layout.byColumn, viewport.top, viewBottom);

  return (
    <div
      className="fs-virtual-waterfall-container"
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="瀑布流"
    >
      <div className="fs-virtual-waterfall-list" style={{ height: layout.height }}>
        {cardWidth > 0 && visibleCards.map(({ item, x, y, imageHeight }) => (
          <WaterfallItem
            key={item.id}
            id={item.id}
            x={x}
            y={y}
            width={cardWidth}
            onMeasure={onMeasure}
          >
            {renderItem ? renderItem(item, imageHeight) : (
              <div
                className="test-item"
                style={{ height: imageHeight, backgroundColor: item.bgColor }}
              />
            )}
          </WaterfallItem>
        ))}
      </div>
      {failed && (
        <div className="fs-virtual-waterfall-error">
          <span role="status">本页加载失败。</span>
          <button type="button" onClick={() => setFeed((prev) => ({ ...prev, failed: false }))}>
            重新加载
          </button>
        </div>
      )}
    </div>
  );
}
