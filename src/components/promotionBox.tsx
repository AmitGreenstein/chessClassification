import "../cssComponents/promotionBoxCss.css";
import { useState } from "react";

interface Props {
  pawnColor: boolean; //true for white, false for black
  xPosition: number;
  board: string[][];
  setBoard: React.Dispatch<React.SetStateAction<string[][]>>;
}

function PromotionBox({ pawnColor, xPosition, board, setBoard }: Props) {
  const [promotionPiece, setPromotionPiece] = useState<string>("");

  // Function to handle the promotion piece selection
  let onPromotionClick = (piece: string) => {
    setPromotionPiece(piece);

    // Update the board with the new piece
    let tempBoard = [...board];
    tempBoard[0][xPosition] = piece;
    setBoard(tempBoard);
  };

  return (
    <>
      {pawnColor && (
        <div className="promotionColumn">
          <div
            className="promotionCell wq"
            onClick={() => {
              onPromotionClick("Q");
            }}
          ></div>
          <div
            className="promotionCell wn"
            onClick={() => {
              onPromotionClick("N");
            }}
          ></div>
          <div
            className="promotionCell wr"
            onClick={() => {
              onPromotionClick("R");
            }}
          ></div>
          <div
            className="promotionCell wb"
            onClick={() => {
              onPromotionClick("B");
            }}
          ></div>
          <div>{promotionPiece}</div>
        </div>
      )}
    </>
  );
}

export default PromotionBox;
