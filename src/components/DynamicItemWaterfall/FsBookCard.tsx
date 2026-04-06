import React from "react";
import "./styles/FsBookCard.scss";

export interface ICardDetail {
  bgColor: string;
  title: string;
  author: string;
  imageHeight: number;
  [key: string]: unknown;
}

interface FsBookCardProps {
  detail: ICardDetail;
}

const FsBookCard: React.FC<FsBookCardProps> = ({ detail }) => {
  return (
    <div className="fs-book-card-container">
      <div
        className="fs-book-card-image"
        style={{
          height: `${detail.imageHeight}px`,
          backgroundColor: detail.bgColor,
        }}
      >
        {/* <img src={detail.url} alt="" /> */}
      </div>

      <div className="fs-book-card-footer">
        <div className="title">{detail.title}</div>

        <div className="author">
          <div className="author-info">
            <div
              className="avatar"
              style={{ backgroundColor: detail.bgColor }}
            />
            {/* <img src={detail.avatar} className="avatar" alt="" /> */}
            <span className="name">{detail.author}</span>
          </div>

          <div className="like">100</div>
        </div>
      </div>
    </div>
  );
};

export default FsBookCard;
