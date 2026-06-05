import { useState, useEffect } from "react";
import "../cssComponents/chessBoardCss.css";
import PromotionBox from "./promotionBox";

function ChessBoard() {
  const [board, setBoard] = useState<string[][]>(
    Array.from({ length: 8 }, () => Array(8).fill("")),
  );
  const [prevBoard, setPrevBoard] = useState<string[][]>(
    Array.from({ length: 8 }, () => Array(8).fill("")),
  );
  const [selectedSquares, setSelectedSquares] = useState<number[][]>([]);
  const [arrowSquares, setArrowSquares] = useState<number[][]>([]); // [startingSquare, endingSquare] where each square is [row, column]
  const [arrows, setArrows] = useState<number[][][]>([]); // array of arrows where each arrow is [startingSquare, endingSquare] and each square is [row, column]
  const [moveOptions, setMoveOptions] = useState<number[][]>([]); // array of all of the squares the piece can move to [[row, column],...]
  const [selectedPiece, setSelectedPiece] = useState<number[]>([]); // which piece was selected [row, column]
  const [lastPieceMoved, setLastPieceMoved] = useState<(string | number)[]>([]); // [piece, fromRow, fromColumn, toRow, toColumn]
  const [promotion, setPromotion] = useState<{
    row: number;
    column: number;
  } | null>(null);
  const [castleRights, setCastleRights] = useState<boolean[]>([
    true,
    true,
    true,
    true,
  ]); // [white can castle king side, white can castle queen side, black can castle king side, black can castle queen side]

  const isSameCapitalisation = (str1: string, str2: string) => {
    if (str1.toUpperCase() === str1 && str2.toUpperCase() === str2) {
      return true;
    }
    if (
      str1.toLocaleLowerCase() === str1 &&
      str2.toLocaleLowerCase() === str2
    ) {
      return true;
    }

    return false;
  };

  // returns an array of possible moves for a supportingh piece(everything except kings) taking into account if their actually legal or not
  const supPieceMoves = (piece: string, row: number, column: number) => {
    // white pawn
    if (piece === "P") {
      let moves = [];
      if (row - 1 >= 0 && row - 1 < 8 && board[row - 1][column] === "") {
        moves.push([row - 1, column]);
        if (
          row - 2 >= 0 &&
          row - 2 < 8 &&
          board[row - 2][column] === "" &&
          row === 6
        ) {
          moves.push([row - 2, column]);
        }
      }
      return moves;
    }
    // black pawn
    if (piece === "p") {
      let moves = [];
      if (row + 1 >= 0 && row + 1 < 8 && board[row + 1][column] === "") {
        moves.push([row + 1, column]);
        if (
          row + 2 >= 0 &&
          row + 2 < 8 &&
          board[row + 2][column] === "" &&
          row === 1
        ) {
          moves.push([row + 2, column]);
        }
      }
      return moves;
    }
    // white + black knight
    if (piece === "n" || piece === "N") {
      let moves = [];
      for (let i = -2; i < 3; i++) {
        for (let j = -2; j < 3; j++) {
          if (
            Math.abs(i) > 0 &&
            Math.abs(j) > 0 &&
            Math.abs(i) + Math.abs(j) === 3
          ) {
            if (
              row + i >= 0 &&
              row + i < 8 &&
              column + j >= 0 &&
              column + j < 8
            )
              if (board[row + i][column + j] !== "") {
                if (!isSameCapitalisation(piece, board[row + i][column + j])) {
                  moves.push([row + i, column + j]);
                }
              } else {
                moves.push([row + i, column + j]);
              }
          }
        }
      }

      return moves;
    }
    // white + black bishop
    if (piece === "b" || piece === "B") {
      let moves = [];
      let canContinue = [true, true, true, true]; // indexs: 0- left up diagnal, 1- right up diagnal, 2- right down diagnal, 3- left down diagnal
      for (let i = 1; i < 8; i++) {
        // left up diagnal
        if (
          row - i >= 0 &&
          row - i < 8 &&
          column - i >= 0 &&
          column - i < 8 &&
          canContinue[0]
        ) {
          if (board[row - i][column - i] !== "") {
            canContinue[0] = false;
            if (!isSameCapitalisation(piece, board[row - i][column - i])) {
              moves.push([row - i, column - i]);
            }
          } else {
            moves.push([row - i, column - i]);
          }
        }

        // right up diagnal
        if (
          row - i >= 0 &&
          row - i < 8 &&
          column + i >= 0 &&
          column + i < 8 &&
          canContinue[1]
        ) {
          if (board[row - i][column + i] !== "") {
            canContinue[1] = false;
            if (!isSameCapitalisation(piece, board[row - i][column + i])) {
              moves.push([row - i, column + i]);
            }
          } else {
            moves.push([row - i, column + i]);
          }
        }

        // left down diagnal
        if (
          row + i >= 0 &&
          row + i < 8 &&
          column - i >= 0 &&
          column - i < 8 &&
          canContinue[3]
        ) {
          if (board[row + i][column - i] !== "") {
            canContinue[3] = false;
            if (!isSameCapitalisation(piece, board[row + i][column - i])) {
              moves.push([row + i, column - i]);
            }
          } else {
            moves.push([row + i, column - i]);
          }
        }

        // right down diagnal
        if (
          row + i >= 0 &&
          row + i < 8 &&
          column + i >= 0 &&
          column + i < 8 &&
          canContinue[2]
        ) {
          if (board[row + i][column + i] !== "") {
            canContinue[2] = false;
            if (!isSameCapitalisation(piece, board[row + i][column + i])) {
              moves.push([row + i, column + i]);
            }
          } else {
            moves.push([row + i, column + i]);
          }
        }
      }
      return moves;
    }
    // white + black rook
    if (piece === "r" || piece === "R") {
      let moves = [];
      const canContinue = [true, true, true, true]; //indexes: 0- up, 1- down, 2- right, 3-left
      for (let i = 1; i < 8; i++) {
        // up
        if (row - i >= 0 && row - i < 8 && canContinue[0]) {
          if (board[row - i][column] !== "") {
            canContinue[0] = false;
            if (!isSameCapitalisation(piece, board[row - i][column])) {
              moves.push([row - i, column]);
            }
          } else {
            moves.push([row - i, column]);
          }
        }

        //down
        if (row + i >= 0 && row + i < 8 && canContinue[1]) {
          if (board[row + i][column] !== "") {
            canContinue[1] = false;
            if (!isSameCapitalisation(piece, board[row + i][column])) {
              moves.push([row + i, column]);
            }
          } else {
            moves.push([row + i, column]);
          }
        }

        // left
        if (column - i >= 0 && column - i < 8 && canContinue[3]) {
          if (board[row][column - i] !== "") {
            canContinue[3] = false;
            if (!isSameCapitalisation(piece, board[row][column - i])) {
              moves.push([row, column - i]);
            }
          } else {
            moves.push([row, column - i]);
          }
        }

        //right
        if (column + i >= 0 && column + i < 8 && canContinue[2]) {
          if (board[row][column + i] !== "") {
            canContinue[2] = false;
            if (!isSameCapitalisation(piece, board[row][column + i])) {
              moves.push([row, column + i]);
            }
          } else {
            moves.push([row, column + i]);
          }
        }
      }
      return moves;
    }
    // white + black queen
    if (piece === "q" || piece === "Q") {
      let moves = [];
      let canContinue = [true, true, true, true, true, true, true, true]; // indexes: 0-up, 1-down, 2-left, 3-right, 4-up left, 5-up right, 6-down right, 7-down left
      for (let i = 1; i < 8; i++) {
        // left up diagnal
        if (
          row - i >= 0 &&
          row - i < 8 &&
          column - i >= 0 &&
          column - i < 8 &&
          canContinue[4]
        ) {
          if (board[row - i][column - i] !== "") {
            canContinue[4] = false;
            if (!isSameCapitalisation(piece, board[row - i][column - i])) {
              moves.push([row - i, column - i]);
            }
          } else {
            moves.push([row - i, column - i]);
          }
        }
        // right up diagnal
        if (
          row - i >= 0 &&
          row - i < 8 &&
          column + i >= 0 &&
          column + i < 8 &&
          canContinue[5]
        ) {
          if (board[row - i][column + i] !== "") {
            canContinue[5] = false;
            if (!isSameCapitalisation(piece, board[row - i][column + i])) {
              moves.push([row - i, column + i]);
            }
          } else {
            moves.push([row - i, column + i]);
          }
        }
        // left down diagnal
        if (
          row + i >= 0 &&
          row + i < 8 &&
          column - i >= 0 &&
          column - i < 8 &&
          canContinue[7]
        ) {
          if (board[row + i][column - i] !== "") {
            canContinue[7] = false;
            if (!isSameCapitalisation(piece, board[row + i][column - i])) {
              moves.push([row + i, column - i]);
            }
          } else {
            moves.push([row + i, column - i]);
          }
        }
        // right down diagnal
        if (
          row + i >= 0 &&
          row + i < 8 &&
          column + i >= 0 &&
          column + i < 8 &&
          canContinue[6]
        ) {
          if (board[row + i][column + i] !== "") {
            canContinue[6] = false;
            if (!isSameCapitalisation(piece, board[row + i][column + i])) {
              moves.push([row + i, column + i]);
            }
          } else {
            moves.push([row + i, column + i]);
          }
        }
        // up
        if (row - i >= 0 && row - i < 8 && canContinue[0]) {
          if (board[row - i][column] !== "") {
            canContinue[0] = false;
            if (!isSameCapitalisation(piece, board[row - i][column])) {
              moves.push([row - i, column]);
            }
          } else {
            moves.push([row - i, column]);
          }
        }
        //down
        if (row + i >= 0 && row + i < 8 && canContinue[1]) {
          if (board[row + i][column] !== "") {
            canContinue[1] = false;
            if (!isSameCapitalisation(piece, board[row + i][column])) {
              moves.push([row + i, column]);
            }
          } else {
            moves.push([row + i, column]);
          }
        }
        // left
        if (column - i >= 0 && column - i < 8 && canContinue[2]) {
          if (board[row][column - i] !== "") {
            canContinue[2] = false;
            if (!isSameCapitalisation(piece, board[row][column - i])) {
              moves.push([row, column - i]);
            }
          } else {
            moves.push([row, column - i]);
          }
        }
        //right
        if (column + i >= 0 && column + i < 8 && canContinue[3]) {
          if (board[row][column + i] !== "") {
            canContinue[3] = false;
            if (!isSameCapitalisation(piece, board[row][column + i])) {
              moves.push([row, column + i]);
            }
          } else {
            moves.push([row, column + i]);
          }
        }
      }
      return moves;
    }
    // white + black king
    if (piece === "k" || piece === "K") {
    }
    return [[]];
  };

  // returns an array of possible moves for the pawn in the attacking way(taking an-passant into acount)
  const getAtackingMoves = (
    piece: string,
    row: number,
    column: number,
    isCheckingForThreats: boolean = false,
  ) => {
    if (piece === "P") {
      let moves = [];
      // white pawn capture moves
      if (row - 1 >= 0 && row - 1 < 8) {
        if (
          column - 1 >= 0 &&
          column - 1 < 8 &&
          ((board[row - 1][column - 1] !== "" &&
            !isSameCapitalisation(piece, board[row - 1][column - 1])) ||
            (lastPieceMoved[0] === "p" &&
              lastPieceMoved[1] === 1 &&
              lastPieceMoved[3] === 3 &&
              row === 3 &&
              lastPieceMoved[4] === column - 1))
        ) {
          moves.push([row - 1, column - 1]);
        }
        if (
          column + 1 >= 0 &&
          column + 1 < 8 &&
          ((board[row - 1][column + 1] !== "" &&
            !isSameCapitalisation(piece, board[row - 1][column + 1])) ||
            (lastPieceMoved[0] === "p" &&
              lastPieceMoved[1] === 1 &&
              lastPieceMoved[3] === 3 &&
              row === 3 &&
              lastPieceMoved[4] === column + 1))
        ) {
          moves.push([row - 1, column + 1]);
        }
      }
      return moves;
    }
    if (piece === "p") {
      let moves = [];
      // black pawn capture moves
      if (row + 1 >= 0 && row + 1 < 8) {
        if (
          column - 1 >= 0 &&
          column - 1 < 8 &&
          (isCheckingForThreats === true ||
            (board[row + 1][column - 1] !== "" &&
              !isSameCapitalisation(piece, board[row + 1][column - 1])) ||
            (lastPieceMoved[0] === "P" &&
              lastPieceMoved[1] === 6 &&
              lastPieceMoved[3] === 4 &&
              row === 4 &&
              lastPieceMoved[4] === column - 1))
        ) {
          moves.push([row + 1, column - 1]);
        }
        if (
          column + 1 >= 0 &&
          column + 1 < 8 &&
          (isCheckingForThreats === true ||
            (board[row + 1][column + 1] !== "" &&
              !isSameCapitalisation(piece, board[row + 1][column + 1])) ||
            (lastPieceMoved[0] === "P" &&
              lastPieceMoved[1] === 6 &&
              lastPieceMoved[3] === 4 &&
              row === 4 &&
              lastPieceMoved[4] === column + 1))
        ) {
          moves.push([row + 1, column + 1]);
        }
      }
      return moves;
    }
    return [];
  };

  const getKingMoves = (piece: string, row: number, column: number) => {
    // normal king moves
    let moves = [];
    for (let i = -1; i < 2; i += 2) {
      for (let j = -1; j < 2; j += 2) {
        if (row + i >= 0 && row + i < 8 && column + j >= 0 && column + j < 8) {
          if (board[row + i][column + j] !== "") {
            if (!isSameCapitalisation(piece, board[row + i][column + j])) {
              moves.push([row + i, column + j]);
            }
          } else {
            moves.push([row + i, column + j]);
          }
        }
      }
      if (row + i >= 0 && row + i < 8) {
        if (board[row + i][column] !== "") {
          if (!isSameCapitalisation(piece, board[row + i][column])) {
            moves.push([row + i, column]);
          }
        } else {
          moves.push([row + i, column]);
        }
      }
      if (column + i >= 0 && column + i < 8) {
        if (board[row][column + i] !== "") {
          if (!isSameCapitalisation(piece, board[row][column + i])) {
            moves.push([row, column + i]);
          }
        } else {
          moves.push([row, column + i]);
        }
      }
    }

    // castling moves
    if (piece === "K") {
      // white king
      if (castleRights[0]) {
        // king side
        if (board[7][5] === "" && board[7][6] === "") {
          moves.push([7, 6]);
        }
      }
      if (castleRights[1]) {
        // queen side
        if (board[7][1] === "" && board[7][2] === "" && board[7][3] === "") {
          moves.push([7, 2]);
        }
      }
    } else if (piece === "k") {
      // black king
      if (castleRights[2]) {
        // king side
        if (board[0][5] === "" && board[0][6] === "") {
          moves.push([0, 6]);
        }
      }
      if (castleRights[3]) {
        // queen side
        if (board[0][1] === "" && board[0][2] === "" && board[0][3] === "") {
          moves.push([0, 2]);
        }
      }
    }
    return moves;
  };

  // checks if a square is threatened by the opponent's pieces, used for checking if king is in check and if castling moves are legal
  // team is 0 for white and 1 for black and is the opponent team that is threatening the square(if checking for white then team is black)
  const isSquareThreatened = (row: number, column: number, oppTeam: number) => {
    const getPieceTeam = (piece: string) => {
      if (piece.toUpperCase() === piece) {
        return 0;
      }
      return 1;
    };
    const isIncluded = (move: number[]) =>
      move[0] === row && move[1] === column;
    let piece = "";
    let tempMoves = [];
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        piece = board[i][j];
        if (
          piece !== "" &&
          getPieceTeam(piece) === oppTeam &&
          !(i == row && j === column)
        ) {
          if (piece.toLowerCase() === "k") {
            tempMoves = getKingMoves(piece, i, j);
            if (tempMoves.some(isIncluded)) {
              return true;
            }
          } else {
            if (piece.toLowerCase() !== "p") {
              tempMoves = supPieceMoves(piece, i, j);
              if (tempMoves.some(isIncluded)) {
                return true;
              }
            }
            tempMoves = getAtackingMoves(piece, i, j, true);
            if (tempMoves.some(isIncluded)) {
              return true;
            }
          }
        }
      }
    }
    return false;
  };

  // returns an array of possible moves for a piece taking into account if their actually legal or not
  const pieceMoves = (piece: string, row: number, column: number) => {
    if (
      piece.toLowerCase() === "p" ||
      piece.toLowerCase() === "n" ||
      piece.toLowerCase() === "b" ||
      piece.toLowerCase() === "r" ||
      piece.toLowerCase() === "q"
    ) {
      if (piece.toLowerCase() === "p") {
        return getAtackingMoves(piece, row, column).concat(
          supPieceMoves(piece, row, column),
        );
      }
      return supPieceMoves(piece, row, column);
    }
    if (piece.toLowerCase() === "k") {
      let moves = getKingMoves(piece, row, column);
      let legalMoves = [];
      let oppTeam = piece.toUpperCase() === piece ? 1 : 0;
      for (let i = 0; i < moves.length; i++) {
        if (!isSquareThreatened(moves[i][0], moves[i][1], oppTeam)) {
          legalMoves.push(moves[i]);
        }
      }
      return legalMoves;
    }
    return [[]];
  };

  //checks if a square is in piece moves
  const isSquareInPieceMoves = (row: number, column: number) => {
    for (let i = 0; i < moveOptions.length; i++) {
      if (moveOptions[i][0] === row && moveOptions[i][1] === column) {
        return true;
      }
    }
    return false;
  };

  const drawPieceMoveOptions = () => {
    const canvas = document.getElementById(
      "selectedPieceCanvas",
    ) as HTMLCanvasElement;
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < moveOptions.length; i++) {
      let cords = getPositionFromSquare(moveOptions[i][0], moveOptions[i][1]);
      ctx.beginPath();
      ctx.arc(cords[0], cords[1], 15, 0, 2 * Math.PI);
      ctx.fillStyle = "rgba(88, 88, 88, 0.4)";
      ctx.fill();
      ctx.strokeStyle = "rgba(88, 88, 88, 0.4)";
      ctx.stroke();
    }
  };

  // capital letters are for white pieces and lowercase letters are for black pieces
  const reStartBoard = () => {
    let blackPieceOrder = ["r", "n", "b", "q", "k", "b", "n", "r"];
    let whitePieceOrder = ["R", "N", "B", "Q", "K", "B", "N", "R"];
    let boardCopy = [...board];
    for (let i = 0; i < 8; i++) {
      boardCopy[0][i] = blackPieceOrder[i];
      boardCopy[1][i] = "p";
      boardCopy[7][i] = whitePieceOrder[i];
      boardCopy[6][i] = "P";
    }
    setBoard(boardCopy);
    setPrevBoard(boardCopy);
  };

  const handleCellClick = (rowIndex: number, cellIndex: number) => {
    if (!containSelectedSquares(rowIndex, cellIndex)) {
      setSelectedSquares([...selectedSquares, [rowIndex, cellIndex]]);
    } else {
      removeSelectedSquares(rowIndex, cellIndex);
    }
  };

  const containSelectedSquares = (row: number, column: number) => {
    for (let i = 0; i < selectedSquares.length; i++) {
      if (selectedSquares[i][0] === row && selectedSquares[i][1] === column)
        return true;
    }
    return false;
  };

  const containArrowSquares = (arrow: number[][]) => {
    for (let i = 0; i < arrows.length; i++) {
      if (
        arrows[i][0][0] === arrow[0][0] &&
        arrows[i][0][1] === arrow[0][1] &&
        arrows[i][1][0] === arrow[1][0] &&
        arrows[i][1][1] === arrow[1][1]
      )
        return true;
    }
    return false;
  };

  const removeSelectedSquares = (row: number, column: number) => {
    let newSelectedSquares = [];
    for (let i = 0; i < selectedSquares.length; i++) {
      if (selectedSquares[i][0] !== row || selectedSquares[i][1] !== column) {
        newSelectedSquares.push(selectedSquares[i]);
      }
    }
    setSelectedSquares(newSelectedSquares);
  };

  const handleOnMouseDown = (
    e: React.MouseEvent,
    rowIndex: number,
    cellIndex: number,
  ) => {
    // right click
    if (e.button === 2) {
      let tempArrowSquares = [rowIndex, cellIndex];
      setArrowSquares([tempArrowSquares]);
    }
    // left click
    if (e.button === 0) {
      setSelectedSquares([]);
      setArrowSquares([]);
      setArrows([]);
      setMoveOptions([]);

      // clears the arrows from the canvas
      const canvas = document.getElementById(
        "chessCanvas",
      ) as HTMLCanvasElement;
      const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (promotion !== null) {
        let temp = [...prevBoard];
        setBoard(temp);
        setPromotion(null);
      }

      // selects a piece
      if (board[rowIndex][cellIndex] !== "") {
        setSelectedPiece([rowIndex, cellIndex]);
      }

      // moves a piece if the move is valid
      if (isSquareInPieceMoves(rowIndex, cellIndex)) {
        let tempBoard = board.map((row) => [...row]);
        let piece = board[selectedPiece[0]][selectedPiece[1]];

        // checks for castling moves to remove castling rights accordingly
        if (piece === "K" || piece === "k") {
          // castling
          if (piece === "K") {
            if (selectedPiece[1] === 4 && cellIndex === 6) {
              tempBoard[7][5] = "R";
              tempBoard[7][7] = "";
              setCastleRights([false, false, castleRights[2], castleRights[3]]);
            }
            if (selectedPiece[1] === 4 && cellIndex === 2) {
              tempBoard[7][3] = "R";
              tempBoard[7][0] = "";
              setCastleRights([false, false, castleRights[2], castleRights[3]]);
            }
          }
          if (piece === "k") {
            if (selectedPiece[1] === 4 && cellIndex === 6) {
              tempBoard[0][5] = "r";
              tempBoard[0][7] = "";
              setCastleRights([castleRights[0], castleRights[1], false, false]);
            }
            if (selectedPiece[1] === 4 && cellIndex === 2) {
              tempBoard[0][3] = "r";
              tempBoard[0][0] = "";
              setCastleRights([castleRights[0], castleRights[1], false, false]);
            }
          }

          // regular king move removes castling rights
          if (piece === "K") {
            setCastleRights([false, false, castleRights[2], castleRights[3]]);
          }
          if (piece === "k") {
            setCastleRights([castleRights[0], castleRights[1], false, false]);
          }
        } else if (piece === "R" || piece === "r") {
          // removes castling rights when rook is moved
          if (piece === "R") {
            if (selectedPiece[0] === 7 && selectedPiece[1] === 0) {
              setCastleRights([
                castleRights[0],
                false,
                castleRights[2],
                castleRights[3],
              ]);
            }
            if (selectedPiece[0] === 7 && selectedPiece[1] === 7) {
              setCastleRights([
                false,
                castleRights[1],
                castleRights[2],
                castleRights[3],
              ]);
            }
          }
          if (piece === "r") {
            if (selectedPiece[0] === 0 && selectedPiece[1] === 0) {
              setCastleRights([
                castleRights[0],
                castleRights[1],
                castleRights[2],
                false,
              ]);
            }
            if (selectedPiece[0] === 0 && selectedPiece[1] === 7) {
              setCastleRights([
                castleRights[0],
                castleRights[1],
                false,
                castleRights[3],
              ]);
            }
          }
        }

        // moves the piece
        tempBoard[rowIndex][cellIndex] = piece;
        tempBoard[selectedPiece[0]][selectedPiece[1]] = "";

        // an-passant
        if (
          piece === "P" &&
          lastPieceMoved.length > 0 &&
          lastPieceMoved[0] === "p" &&
          lastPieceMoved[1] === 1 &&
          lastPieceMoved[3] === 3 &&
          rowIndex === 2
        ) {
          if (lastPieceMoved[4] === cellIndex) {
            tempBoard[3][lastPieceMoved[4]] = "";
          }
        } else {
          if (
            piece === "p" &&
            lastPieceMoved.length > 0 &&
            lastPieceMoved[0] === "P" &&
            lastPieceMoved[1] === 6 &&
            lastPieceMoved[3] === 4 &&
            rowIndex === 5
          ) {
            if (lastPieceMoved[4] === cellIndex) {
              tempBoard[4][lastPieceMoved[4]] = "";
            }
          }
        }

        // promotion
        if (
          (piece === "P" && rowIndex === 0) ||
          (piece === "p" && rowIndex === 7)
        ) {
          setPromotion({ row: rowIndex, column: cellIndex });
        }

        // sets previous move for an-passant and more
        setLastPieceMoved([
          piece,
          selectedPiece[0],
          selectedPiece[1],
          rowIndex,
          cellIndex,
        ]);

        // updates the board
        setPrevBoard([...board]);
        setBoard(tempBoard);
      }
    }
  };

  const handleOnMouseUp = (
    e: React.MouseEvent,
    rowIndex: number,
    cellIndex: number,
  ) => {
    if (e.button === 2) {
      if (arrowSquares[0][0] === rowIndex && arrowSquares[0][1] === cellIndex) {
        setArrowSquares([]);
        handleCellClick(rowIndex, cellIndex);
      } else {
        let tempArrowSquares = [rowIndex, cellIndex];
        setArrowSquares([...arrowSquares, tempArrowSquares]);
      }
    }
  };

  // retunrs [x, y] of the middle of the square
  const getPositionFromSquare = (rowIndex: number, cellIndex: number) => {
    return [50 + cellIndex * 100, 50 + rowIndex * 100];
  };

  const getArrowSize = (arrow: number[][]) => {
    return Math.sqrt(
      Math.pow(arrow[0][0] - arrow[1][0], 2) +
        Math.pow(arrow[0][1] - arrow[1][1], 2),
    );
  };

  const drawTriangle = (
    ctx: CanvasRenderingContext2D,
    fromx: number,
    fromy: number,
    tox: number,
    toy: number,
    r: number,
  ) => {
    let x_center = tox;
    let y_center = toy;

    let angle;
    let x;
    let y;

    ctx.beginPath();

    angle = Math.atan2(toy - fromy, tox - fromx);
    x = r * Math.cos(angle) + x_center;
    y = r * Math.sin(angle) + y_center;

    ctx.moveTo(x, y);

    angle += (1 / 3) * (2 * Math.PI);
    x = r * Math.cos(angle) + x_center;
    y = r * Math.sin(angle) + y_center;

    ctx.lineTo(x, y);

    angle += (1 / 3) * (2 * Math.PI);
    x = r * Math.cos(angle) + x_center;
    y = r * Math.sin(angle) + y_center;

    ctx.lineTo(x, y);

    ctx.closePath();

    ctx.fillStyle = "rgb(249 186 63 / 90%)";
    ctx.fill();
  };

  // returns a point [x, y] which is an offset away from the ending point
  const getPosOfTrianglePoint = (
    startingPoint: number[],
    endingPoint: number[],
    triangleSize: number,
  ) => {
    let x1 = endingPoint[0];
    let y1 = endingPoint[1];
    let x2 = startingPoint[0];
    let y2 = startingPoint[1];

    let angle = Math.atan(Math.abs(y2 - y1) / Math.abs(x2 - x1));

    if (y1 > y2) {
      let y = y1 - triangleSize * Math.sin(angle);
      if (x1 > x2) {
        let x = x1 - triangleSize * Math.cos(angle);
        return [x, y];
      } else {
        let x = x1 + triangleSize * Math.cos(angle);
        return [x, y];
      }
    } else {
      let y = y1 + triangleSize * Math.sin(angle);
      if (x1 > x2) {
        let x = x1 - triangleSize * Math.cos(angle);
        return [x, y];
      } else {
        let x = x1 + triangleSize * Math.cos(angle);
        return [x, y];
      }
    }

    return [x1, y1];
  };

  const onPieceClick = (row: number, column: number) => {
    let moves = pieceMoves(board[row][column], row, column);
    setMoveOptions(moves);
  };

  useEffect(() => {
    reStartBoard();
  }, []);

  useEffect(() => {
    if (arrowSquares.length === 2) {
      if (!containArrowSquares([...arrowSquares])) {
        let startingSquarePos = getPositionFromSquare(
          arrowSquares[0][0],
          arrowSquares[0][1],
        );
        let endingSquarePos = getPositionFromSquare(
          arrowSquares[1][0],
          arrowSquares[1][1],
        );

        // looks for "knight move" arrow
        if (getArrowSize(arrowSquares) === Math.sqrt(5)) {
          // looks for the arrow that goes 2 squares
          if (
            Math.abs(arrowSquares[0][0] - arrowSquares[1][0]) >=
            Math.abs(arrowSquares[0][1] - arrowSquares[1][1])
          ) {
            // vertical "knight move" arrow
            let middleSquarePos = getPositionFromSquare(
              arrowSquares[1][0],
              arrowSquares[0][1],
            );
            let trianglePointPos = getPosOfTrianglePoint(
              middleSquarePos,
              endingSquarePos,
              26,
            );
            let newLineEndpos = getPosOfTrianglePoint(
              middleSquarePos,
              endingSquarePos,
              38.5,
            );
            const canvas = document.getElementById(
              "chessCanvas",
            ) as HTMLCanvasElement;
            const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
            ctx.beginPath();
            ctx.moveTo(startingSquarePos[0], startingSquarePos[1]);
            ctx.lineTo(middleSquarePos[0], middleSquarePos[1]);
            ctx.lineTo(newLineEndpos[0], newLineEndpos[1]);
            ctx.lineWidth = 20;
            ctx.strokeStyle = "rgb(249 186 63 / 90%)";
            ctx.stroke();
            drawTriangle(
              ctx,
              middleSquarePos[0],
              middleSquarePos[1],
              trianglePointPos[0],
              trianglePointPos[1],
              26,
            );
          } else {
            // horizontal "knight move" arrow
            let middleSquarePos = getPositionFromSquare(
              arrowSquares[0][0],
              arrowSquares[1][1],
            );

            let trianglePointPos = getPosOfTrianglePoint(
              middleSquarePos,
              endingSquarePos,
              26,
            );
            let newLineEndpos = getPosOfTrianglePoint(
              middleSquarePos,
              endingSquarePos,
              38.5,
            );
            const canvas = document.getElementById(
              "chessCanvas",
            ) as HTMLCanvasElement;
            const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
            ctx.beginPath();
            ctx.moveTo(startingSquarePos[0], startingSquarePos[1]);
            ctx.lineTo(middleSquarePos[0], middleSquarePos[1]);
            ctx.lineTo(newLineEndpos[0], newLineEndpos[1]);
            ctx.lineWidth = 20;
            ctx.strokeStyle = "rgb(249 186 63 / 90%)";
            ctx.stroke();
            drawTriangle(
              ctx,
              middleSquarePos[0],
              middleSquarePos[1],
              trianglePointPos[0],
              trianglePointPos[1],
              26,
            );
          }
        } else {
          //regular arrow
          const canvas = document.getElementById(
            "chessCanvas",
          ) as HTMLCanvasElement;
          const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;

          let trianglePointPos = getPosOfTrianglePoint(
            startingSquarePos,
            endingSquarePos,
            26,
          );
          let newLineEndpos = getPosOfTrianglePoint(
            startingSquarePos,
            endingSquarePos,
            38.5,
          );
          ctx.beginPath();
          ctx.moveTo(startingSquarePos[0], startingSquarePos[1]);
          ctx.lineTo(newLineEndpos[0], newLineEndpos[1]);
          ctx.lineWidth = 20;
          ctx.strokeStyle = "rgb(249 186 63 / 90%)";
          ctx.stroke();
          drawTriangle(
            ctx,
            startingSquarePos[0],
            startingSquarePos[1],
            trianglePointPos[0],
            trianglePointPos[1],
            26,
          );
        }

        if (!containArrowSquares([...arrowSquares])) {
          setArrows([...arrows, [...arrowSquares]]);
        }
      }
    }
  }, [arrowSquares]);

  useEffect(() => {
    drawPieceMoveOptions();
  }, [moveOptions]);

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
                    (cellIndex + rowIndex) % 2 === 0 &&
                    containSelectedSquares(rowIndex, cellIndex)
                      ? "wSelectedCell cell"
                      : (cellIndex + rowIndex) % 2 === 0 &&
                          !containSelectedSquares(rowIndex, cellIndex)
                        ? "whiteCell cell"
                        : (cellIndex + rowIndex) % 2 !== 0 &&
                            containSelectedSquares(rowIndex, cellIndex)
                          ? "bSelectedCell cell"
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

        <canvas
          className="canvas"
          id="chessCanvas"
          height="800"
          width="800"
        ></canvas>

        <canvas
          className="selectedPieceCanvas"
          id="selectedPieceCanvas"
          height="800"
          width="800"
        ></canvas>
      </div>
      <div>
        {arrowSquares.length > 0
          ? arrowSquares.map((square, index) => (
              <div key={index}>
                {square[0].toString()}, {square[1].toString()}
              </div>
            ))
          : "No arrows selected"}
      </div>
      <div>{arrows.length}</div>
      <div>{"[" + selectedPiece[0] + " " + selectedPiece[1] + "]"}</div>
      <div>
        {"[" +
          lastPieceMoved[0] +
          " " +
          lastPieceMoved[1] +
          " " +
          lastPieceMoved[2] +
          " " +
          lastPieceMoved[3] +
          " " +
          lastPieceMoved[4] +
          "]"}
      </div>
      <div>
        {promotion !== null &&
          "Promotion at: [" + promotion.row + " " + promotion.column + "]"}
      </div>
    </>
  );
}

export default ChessBoard;
