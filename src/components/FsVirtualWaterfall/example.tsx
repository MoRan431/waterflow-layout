import { FsVirtualWaterfall } from "./index";
import FsBookCard from "../DynamicItemWaterfall/FsBookCard";
import data1 from "../../data/data1.json";
import data2 from "../../data/data2.json";

const colors = ["#409eff", "#67c23a", "#e6a23c", "#f56c6c", "#909399"];
const list = [...data1.data.items, ...data2.data.items].map(({ id, note_card }, index) => ({
  id,
  width: note_card.cover.width,
  height: note_card.cover.height,
  title: note_card.display_title,
  author: note_card.user.nickname,
  likeCount: note_card.interact_info.liked_count,
  bgColor: colors[index % colors.length],
}));

async function getData(page: number, pageSize: number) {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  return list.slice((page - 1) * pageSize, page * pageSize);
}

const gap = 15;

function feedColumns(width: number) {
  // 双列时为标题、作者和点赞数至少保留 140px，增加列数时每列至少 220px。
  if (width < 2 * 140 + gap) return 1;
  return Math.max(2, Math.floor((width + gap) / (220 + gap)));
}

export const WaterfallDemo = () => (
  <main className="feed-page">
    <FsVirtualWaterfall
      request={getData}
      gap={gap}
      pageSize={15}
      column={feedColumns}
      renderItem={(item, imageHeight) => (
        <FsBookCard detail={{ ...item, imageHeight }} />
      )}
    />
  </main>
);
