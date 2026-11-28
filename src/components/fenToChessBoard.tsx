function fenToChessBoard(fen: string) {
  const getBoardFromFen = (fen: string) => {
    const rows = fen.split(" ")[0].split("/");
    const board: string[][] = [];
    for (const row of rows) {
      const boardRow: string[] = [];
      for (const char of row) {
        if (isNaN(parseInt(char))) {
          boardRow.push(char);
        } else {
          boardRow.push(...Array(parseInt(char)).fill(""));
        }
      }
      board.push(boardRow);
    }
    return board;
  };
  const board = getBoardFromFen(fen);
  return (
    <>
      <div className="chessBoardContainer">
        <div className="board">
          {board.map((row, rowIndex) => (
            <div key={rowIndex} className="row">
              {row.map((cell, cellIndex) => (
                <div
                  key={cellIndex}
                  className={
                    (cellIndex + rowIndex) % 2 === 0
                      ? "whiteCell cell"
                      : "blackCell cell"
                  }
                  onContextMenu={(e) => {
                    e.preventDefault();
                  }}
                  onMouseDown={(e) => handleOnMouseDown(e, rowIndex, cellIndex)}
                  onMouseUp={(e) => {
                    handleOnMouseUp(e, rowIndex, cellIndex);
                  }}
                >
                  {/* renders column letters */}
                  {rowIndex === 7 && (
                    <div
                      className={
                        (cellIndex + 97) % 2 === 0
                          ? "columnLetter wColumnLetter"
                          : "columnLetter bColumnLetter"
                      }
                    >
                      {String.fromCharCode(cellIndex + 97)}
                    </div>
                  )}

                  {/* renders row numbers */}
                  {cellIndex === 0 && (
                    <div
                      className={
                        rowIndex % 2 === 0
                          ? "rowNumber wRowNumber"
                          : "rowNumber bRowNumber"
                      }
                    >
                      {8 - rowIndex}
                    </div>
                  )}

                  {/*only renders a piece if there is one in the cell*/}
                  {cell !== "" &&
                    (promotion === null ||
                      promotion.row !== rowIndex ||
                      promotion.column !== cellIndex) && (
                      <div
                        className={
                          cell === cell.toUpperCase()
                            ? "cell w" + cell.toLowerCase()
                            : "cell b" + cell.toLowerCase()
                        }
                        onClick={() => onPieceClick(rowIndex, cellIndex)}
                      ></div>
                    )}

                  {promotion !== null &&
                    promotion.row === rowIndex &&
                    promotion.column === cellIndex && (
                      <div>
                        <PromotionBox
                          xPosition={cellIndex}
                          setBoard={setBoard}
                          setPrevBoard={setPrevBoard}
                          board={board}
                          pawnColor={rowIndex === 0 ? true : false}
                          setPromotion={setPromotion}
                        />
                      </div>
                    )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default fenToChessBoard;
