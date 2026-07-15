import { useState, useEffect } from "react";
import {Square , Piece, Pawn, Rook, Knight ,Bishop, Queen, King} from "../classes/Classes.ts";
import "../cssComponents/chessBoardCss.css";
import PromotionBox from "./promotionBox";


function Board() {

    const [board, setBoard] = useState<Square[][]>(
        Array.from({ length: 8 }, () => Array(8).fill(new Square(-1,-1, ""))),
    );
    const [prevBoard, setPrevBoard] = useState<Square[][]>(
        Array.from({ length: 8 }, () => Array(8).fill(new Square(-1,-1, ""))),
    );
    const [selectedSquares, setSelectedSquares] = useState<Square[]>([]); // a list of all selected squares
    const [arrowSquares, setArrowSquares] = useState<Square[]>([]); // [startingSquare, endingSquare]
    const [arrows, setArrows] = useState<Square[][]>([]); // array of arrows where each arrow is [startingSquare, endingSquare]
    const [moveOptions, setMoveOptions] = useState<Square[]>([]); // array of all of the squares the selected piece can move to
    const [selectedPiece, setSelectedPiece] = useState<Piece | null>(null); // the piece the user has selected to move
    const [lastPieceMoved, setLastPieceMoved] = useState<(Piece | Square | null)>(null); // [piece, startingSquare] the piece class contains the location of the piece and so does the square class


    return (
        <>

        </>
    );
}

export default Board;
