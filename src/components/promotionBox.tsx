import "../cssComponents/promotionBoxCss.css";
import { useState } from "react";

interface Props {
  pawnColor: boolean; //true for white, false for black
  xPosition: number;
  board: string[][];
  setBoard: React.Dispatch<React.SetStateAction<string[][]>>;
  setPrevBoard: React.Dispatch<React.SetStateAction<string[][]>>;
  setPromotion: React.Dispatch<
    React.SetStateAction<{ row: number; column: number } | null>
  >;
}

function PromotionBox({
  pawnColor,
  xPosition,
  board,
  setBoard,
  setPrevBoard,
  setPromotion,
}: Props) {
  // Function to handle the promotion piece selection
  let onPromotionClick = (
    e: React.MouseEvent<HTMLDivElement>,
    piece: string,
  ) => {
    e.stopPropagation(); // Blocks the parent .cell from hearing the click

    const promotionRow = pawnColor ? 0 : 7; // Determine the row based on the pawn color
    // Update the board with the new piece
    let tempBoard = [...board];
    tempBoard[promotionRow][xPosition] = piece;
    setPrevBoard([...board]);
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
            onMouseDown={(e) => {
              onPromotionClick(e, "Q");
            }}
          ></div>
          <div
            className="promotionCell wn"
            onMouseDown={(e) => {
              onPromotionClick(e, "N");
            }}
          ></div>
          <div
            className="promotionCell wr"
            onMouseDown={(e) => {
              onPromotionClick(e, "R");
            }}
          ></div>
          <div
            className="promotionCell wb"
            onMouseDown={(e) => {
              onPromotionClick(e, "B");
            }}
          ></div>
        </div>
      )}

      {!pawnColor && (
        <div className="promotionColumnB">
          <div
            className="promotionCell bq"
            onMouseDown={(e) => {
              onPromotionClick(e, "q");
            }}
          ></div>
          <div
            className="promotionCell bn"
            onMouseDown={(e) => {
              onPromotionClick(e, "n");
            }}
          ></div>
          <div
            className="promotionCell br"
            onMouseDown={(e) => {
              onPromotionClick(e, "r");
            }}
          ></div>
          <div
            className="promotionCell bb"
            onMouseDown={(e) => {
              onPromotionClick(e, "b");
            }}
          ></div>
        </div>
      )}
    </>
  );
}

export default PromotionBox;
