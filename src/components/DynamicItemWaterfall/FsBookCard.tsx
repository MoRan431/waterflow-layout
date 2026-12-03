import "./FsBookCard.scss";

export interface ICardDetail {
  bgColor: string;
  title: string;
  author: string;
  likeCount?: string;
  imageHeight: number;
  [key: string]: unknown;
}

interface FsBookCardProps {
  detail: ICardDetail;
}

export default function FsBookCard({ detail }: FsBookCardProps) {
  return (
    <article className="fs-book-card-container">
      <div
        className="fs-book-card-image"
        style={{
          height: `${detail.imageHeight}px`,
          backgroundColor: detail.bgColor,
        }}
        aria-hidden="true"
      />

      <div className="fs-book-card-footer">
        <div className="title">{detail.title}</div>

        <div className="author">
          <div className="author-info">
            <div
              className="avatar"
              style={{ backgroundColor: detail.bgColor }}
            />
            <span className="name">{detail.author}</span>
          </div>

          <span className="like" title="点赞数">{detail.likeCount ?? "—"}</span>
        </div>
      </div>
    </article>
  );
}
