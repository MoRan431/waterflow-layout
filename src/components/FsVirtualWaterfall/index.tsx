/* eslint-disable react-hooks/refs */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type {
  ICardItem,
  IColumnQueue,
  IRenderItem,
  IVirtualWaterFallProps,
} from "./type";
import rafThrottle from "raf-throttle";

interface IItemRect {
  width: number;
  height: number;
}

export const FsVirtualWaterfall = ({
  column,
  pageSize,
  request,
  gap,
}: IVirtualWaterFallProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const [scrollState, setScrollState] = useState({
    viewWidth: 0,
    viewHeight: 0,
    start: 0,
    measured: false,
  });

  const end = scrollState.viewHeight + scrollState.start;

  const [{ isFinish, loading, currentPage }, setDataState] = useState({
    loading: false, // 发送请求 loading 状态
    isFinish: false, // 请求数据是否已经结束（返回空数据）
    currentPage: 1, // 当前页数
    list: [] as ICardItem[], // 数据源
  });

  const [queueState, setQueueState] = useState({
    queue: Array(column)
      .fill(0)
      .map<IColumnQueue>(() => ({ list: [], height: 0 })), // 存储所有卡片的二维数组
    len: 0, // 存储当前视图上展示的所有卡片数量
  });

  const cardList = queueState.queue.reduce<IRenderItem[]>(
    (pre, { list }) => pre.concat(list),
    [],
  );

  const renderList = cardList.filter(
    (i) => i.h + i.y > scrollState.start && i.y < end,
  );

  const listStyle = useMemo(() => {
    console.log("queueState.queue", queueState.queue);
    const { max } = calc(queueState.queue.map(({ height }) => height));
    return { height: `${max}px` } as CSSProperties;
  }, [queueState.queue]);

  console.log(listStyle);

  const handleScroll = rafThrottle(() => {
    const { scrollTop, clientHeight } = containerRef.current!;
    setScrollState((prev) => ({
      ...prev,
      start: scrollTop,
    }));
    const { min } = calc(queueState.queue.map(({ height }) => height));
    if (scrollTop + clientHeight >= min) {
      if (!loading) {
        loadDataList();
      }
    }
  });

  const generatorItem = (
    itemSizeInfo: Map<string | number, IItemRect>,
    item: ICardItem,
    before: IRenderItem | null,
    index: number, //第index列
  ): IRenderItem => {
    const rect = itemSizeInfo.get(item.id);
    const width = rect!.width;
    const height = rect!.height;
    let y = 0;
    if (before) y = before.y + before.h + gap;

    return {
      item,
      y,
      h: height,
      style: {
        width: `${width}px`,
        height: `${height}px`,
        transform: `translate(${index === 0 ? 0 : (width + gap) * index}px, ${y}px)`,
      },
    };
  };

  const loadDataList = () => {
    if (isFinish || loading) return;

    setDataState((prev) => ({
      ...prev,
      loading: true,
    }));
    request(currentPage, pageSize).then((curList) => {
      if (!curList.length) {
        setDataState((prev) => ({
          ...prev,
          isFinish: true,
          loading: false,
        }));
        return 0;
      }
      const itemSizeInfo = curList.reduce<Map<ICardItem["id"], IItemRect>>(
        (pre, current) => {
          const itemWidth = Math.floor(
            (scrollState.viewWidth - (column - 1) * gap) / column,
          );
          pre.set(current.id, {
            width: itemWidth,
            height: Math.floor((itemWidth * current.height) / current.width),
          });
          return pre;
        },
        new Map(),
      );

      const newQueueState = { ...queueState };
      for (let i = 0; i < curList.length; i++) {
        const { minIndex } = calc(
          newQueueState.queue.map(({ height }) => height),
        );
        const currentColumn = newQueueState.queue[minIndex];
        const before =
          currentColumn.list[currentColumn.list.length - 1] || null;

        const dataItem = curList[i];
        const item = generatorItem(itemSizeInfo, dataItem, before, minIndex);
        currentColumn.list.push(item);
        currentColumn.height = item.y;
      }
      newQueueState.len += curList.length;
      // 更新状态
      setDataState((prev) => ({
        ...prev,
        currentPage: prev.currentPage + 1,
        list: [...prev.list, ...curList],
        loading: false,
      }));
      setQueueState(newQueueState);
    });
  };

  useEffect(() => {
    // 首先测量尺寸
    setScrollState({
      viewWidth: containerRef.current!.clientWidth,
      viewHeight: containerRef.current!.clientHeight,
      start: containerRef.current!.scrollTop,
      measured: true,
    });
  }, []);

  useEffect(() => {
    if (scrollState.measured) {
      loadDataList();
    }
  }, [scrollState.measured]);

  return (
    <div
      className="fs-virtual-waterfall-container"
      ref={containerRef}
      onScroll={handleScroll}
    >
      <div className="fs-virtual-waterfall-list" style={listStyle}>
        {renderList.map(({ item, style }) => {
          return (
            <div
              key={item.id}
              className="fs-virtual-waterfall-item"
              style={style}
            >
              <div
                className="test-item"
                style={{ backgroundColor: item.bgColor }}
              ></div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const calc = (arr: number[]) => {
  let minIndex = 0,
    min = Infinity,
    max = -Infinity;

  arr.forEach((item, index) => {
    if (item < min) {
      min = item;
      minIndex = index;
    }
    if (item > max) {
      max = item;
    }
  });

  return {
    minIndex,
    min,
    max,
  };
};
