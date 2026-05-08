import "../cssComponents/promotionBoxCss.css";
import { useState } from "react";

interface Props {
  pawnColor: boolean; //true for white, false for black
  xPosition: number;
  board: string[][];
  setBoard: React.Dispatch<React.SetStateAction<string[][]>>;
  setPromotion: React.Dispatch<
    React.SetStateAction<{ row: number; column: number } | null>
  >;
}

function PromotionBox({
  pawnColor,
  xPosition,
  board,
  setBoard,
  setPromotion,
}: Props) {
  const [promotionPiece, setPromotionPiece] = useState<string>("");

  // Function to handle the promotion piece selection
  let onPromotionClick = (piece: string) => {
    const promotionRow = pawnColor ? 0 : 7; // Determine the row based on the pawn color
    setPromotionPiece(piece);

    // Update the board with the new piece
    let tempBoard = [...board];
    tempBoard[promotionRow][xPosition] = piece;
    setBoard(tempBoard);

    // Clear the promotion state to hide the promotion box
    setPromotion(null);
  };

  return (
    <>
      {pawnColor && (
        <div className="promotionColumnW">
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
        </div>
      )}

      {!pawnColor && (
        <div className="promotionColumnB">
          <div
            className="promotionCell bq"
            onClick={() => {
              onPromotionClick("q");
            }}
          ></div>
          <div
            className="promotionCell bn"
            onClick={() => {
              onPromotionClick("n");
            }}
          ></div>
          <div
            className="promotionCell br"
            onClick={() => {
              onPromotionClick("r");
            }}
          ></div>
          <div
            className="promotionCell bb"
            onClick={() => {
              onPromotionClick("b");
            }}
          ></div>
        </div>
      )}
    </>
  );
}

export default PromotionBox;
