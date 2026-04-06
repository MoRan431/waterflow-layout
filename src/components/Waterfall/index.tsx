/* eslint-disable react-hooks/refs */
import { useEffect, useRef, useState } from "react";
import "./styles/index.scss";
import type { ICardItem, ICardPos, IWaterFallProps } from "../../type";
import data1 from "../../data/data1.json";
import data2 from "../../data/data2.json";
import rafThrottle from "raf-throttle";

export default function Waterfall({
  column,
  gap,
  pageSize,
  request,
  bottom,
}: IWaterFallProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [
    { page, isFinish, columnHeight, cardList, cardPos, loading },
    setWaterfallState,
  ] = useState({
    isFinish: false, // 判断是否已经没有数据，后续不再发送请求
    page: 1,
    cardWidth: 0, // // 容器内卡片宽度
    cardList: [] as ICardItem[], // 卡片数据源
    cardPos: [] as ICardPos[], // 卡片摆放位置信息
    columnHeight: new Array(column).fill(0) as number[],
    loading: false,
  });

  const handleScroll = rafThrottle(() => {
    if (containerRef.current) {
      const { scrollTop, clientHeight, scrollHeight } = containerRef.current;
      const bottomLeft = scrollHeight - clientHeight - scrollTop;
      if (bottomLeft <= bottom && !loading) {
        getData();
      }
    }
  });

  const getData = () => {
    if (!containerRef.current || isFinish || loading) return;
    setWaterfallState((prev) => ({
      ...prev,
      loading: true,
    }));
    // 计算卡片宽度
    const containerWidth = containerRef.current.clientWidth;
    const cardWidth = (containerWidth - gap * (column - 1)) / column;
    request(page, pageSize).then((list) => {
      if (!list.length) {
        setWaterfallState((prev) => ({
          ...prev,
          isFinish: true,
          loading: false,
        }));
        return;
      }
      // 在内存中计算每张卡片的位置
      const newColumnHeight = [...columnHeight];
      const newCardPos: ICardPos[] = [];

      list.forEach((item) => {
        const cardHeight = Math.floor((item.height * cardWidth) / item.width);

        // 找到最短列
        const minIndex = newColumnHeight.indexOf(Math.min(...newColumnHeight));
        const x = minIndex * (cardWidth + gap);
        const y = newColumnHeight[minIndex];

        newCardPos.push({ width: cardWidth, height: cardHeight, x, y });
        newColumnHeight[minIndex] += cardHeight + gap;
      });

      // 更新状态
      setWaterfallState((prev) => ({
        ...prev,
        page: prev.page + 1,
        cardWidth,
        cardList: [...prev.cardList, ...list],
        cardPos: [...prev.cardPos, ...newCardPos],
        columnHeight: newColumnHeight,
        loading: false,
      }));
    });
  };

  useEffect(() => {
    getData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      className="fs-waterfall-container"
      ref={containerRef}
      onScroll={handleScroll}
    >
      <div className="fs-waterfall-list">
        {cardList.map(({ id }, index) => {
          return (
            <div
              style={{
                height: cardPos[index].height,
                width: cardPos[index].width,
                transform: `translate(${cardPos[index].x}px, ${cardPos[index].y}px)`,
              }}
              key={id}
              className="fs-waterfall-item"
            >
              <div
                className="card-box"
                style={{ background: colorArr[index % colorArr.length] }}
              >
                {/* <img src="item.url" /> */}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const colorArr = ["#409eff", "#67c23a", "#e6a23c", "#f56c6c", "#909399"];
const list1: ICardItem[] = data1.data.items.map((i) => ({
  id: i.id,
  url: i.note_card.cover.url_pre,
  width: i.note_card.cover.width,
  height: i.note_card.cover.height,
}));
const list2: ICardItem[] = data2.data.items.map((i) => ({
  id: i.id,
  url: i.note_card.cover.url_pre,
  width: i.note_card.cover.width,
  height: i.note_card.cover.height,
}));

const list = [...list1, ...list2];

export const Example1 = () => {
  return (
    <div className="app">
      <div className="container">
        <Waterfall
          bottom={20}
          column={4}
          gap={10}
          pageSize={20}
          request={getData}
        ></Waterfall>
      </div>
    </div>
  );
};

const getData = (page: number, pageSize: number) => {
  return new Promise<ICardItem[]>((resolve) => {
    setTimeout(() => {
      resolve(list.slice((page - 1) * pageSize, page * pageSize));
    }, 1000);
  });
};
