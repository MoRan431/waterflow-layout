import { FsVirtualWaterfall } from "./index";
import "./styles/index.scss";
import type { ICardItem } from "./type";
import data1 from "../../data/data1.json";
import data2 from "../../data/data2.json";

export const VirtualWaterfallTest = () => {
  return (
    <div className="app">
      <div className="container">
        <FsVirtualWaterfall
          request={getData}
          gap={15}
          pageSize={15}
          column={3}
        />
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

const colorArr = ["#409eff", "#67c23a", "#e6a23c", "#f56c6c", "#909399"];

const list1: ICardItem[] = data1.data.items.map((i) => ({
  id: i.id,
  width: i.note_card.cover.width,
  height: i.note_card.cover.height,
  title: i.note_card.display_title,
  author: i.note_card.user.nickname,
}));

const list2: ICardItem[] = data2.data.items.map((i) => ({
  id: i.id,
  width: i.note_card.cover.width,
  height: i.note_card.cover.height,
  title: i.note_card.display_title,
  author: i.note_card.user.nickname,
}));

const list = [...list1, ...list2].map((item, index) => ({
  bgColor: colorArr[index % colorArr.length],
  ...item,
}));
