class Square{
    private _char: string;
    private _column: number;
    private _row: number;

    public constructor(column: number, row: number, char: string = ""){
        this._column = column;
        this._row = row;
        this._char = char;
    }
    
    // This function checks if the square is threatened by any of the enemy pieces
    public IsSquareThreatened(enemyPieces: Piece[], board: Square[][]): boolean{
        for (let piece of enemyPieces){
            let moves = piece.GetMoveOptions(board);
            for (let move of moves){
                if (move[0] === this.row && move[1] === this.column){
                    return true;
                }
            }
        }
        return false;
    }

    set char(char: string){
        this._char = char;
    }
    set column(column: number){
        this._column = column;
    }
    set row(row: number){
        this._row = row;
    }
    get char(){
        return this._char;
    }
    get column(){
        return this._column;
    }
    get row(){
        return this._row;
    }
}

class Piece extends Square{
    
    private _team: boolean; //True for white, False for black

    public constructor(column: number, row: number, team: boolean){
        super(column, row);
        this._team = team;
    }
    
    set team(team: boolean){
        this._team = team;
    }
    get team(){
        return this._team;
    }

    // xDir and yDir are direction that have -1, 0, 1 for direction(-1 left, 0 no movement, 1 right) or (-1 up, 0 no movement, 1 down)
    protected GetStraightLineMoves(board: Square[][], xDir: number, yDir: number): number[][]{
        let moves: number[][] = [];
        let selectedSquare = board[this.row][this.column];
        for (let i = 1; i < 8; i++) {
            if (this.row + i * yDir >= 0 && this.row + i * yDir < 8 && this.column + i * xDir >= 0 && this.column + i * xDir < 8) {
                selectedSquare = board[this.row + i * yDir][this.column + i * xDir];
                if (selectedSquare.char !== "") {
                    if (selectedSquare instanceof Piece && selectedSquare.team !== this.team) {
                        moves.push([this.row + i * yDir, this.column + i * xDir]);
                    }
                    break;
                } else {
                moves.push([this.row + i * yDir, this.column + i * xDir]);
                }
            }
            else{
                break;
            }
        }

        return moves;
    }

    // This function is overridden in the child classes
    public GetMoveOptions(board: Square[][], _enemyPieces: Piece[] = []): number[][]{
        let moves: number[][] = [[board[this.row][this.column].row, board[this.row][this.column].column]];
        return moves;
    }
}

// isFirstMove needs to be changed in chessBoard.ts when the pawn moves for the first time
// canBePassanted needs to be changed if the pawn moves two squares forward, and needs to be reset if the enemy pawn does not perform an-passant on the next turn
class Pawn extends Piece{
    private _isFirstMove: boolean;
    private _canBePassanted: boolean;

    public constructor(column: number, row: number, team: boolean){
        // white pawn
        if (team){
            super(column, row, team);
            this.char = "P";
        }
        else{ //black pawn
            super(column, row, team);
            this.char = "p";
        }
        this._isFirstMove = true;
        this._canBePassanted = false;
    }

    public GetMoveOptions(board: Square[][]): number[][]{
        // non attacking moves
        if (this.firstMove){
            return [[this.row + (this.team ? -1 : 1), this.column], [this.row + (this.team ? -2 : 2), this.column]];
        }

        let moves = [];
        let y = this.row + (this.team ? -1 : 1);
        let leftSquare = board[y][this.column - 1];
        let rightSquare = board[y][this.column + 1];
        let leftAnPasSquare = board[this.row][this.column - 1]; //the square the enemy pawn needs to be to perform an-passant on the left side
        let rightAnPasSquare = board[this.row][this.column + 1]; // the square the enemy pawn needs to be to perform an-passant on the right side
        if (y >= 0 && y <= 7){
            // regular move
            moves.push([y, this.column]);

             // attacking moves
            if (this.column - 1 >= 0 && board[y][this.column - 1].char != "" && leftSquare instanceof Piece && leftSquare.team != this.team){
                moves.push([y, this.column - 1]);
            }
            if (this.column + 1 <= 7 && board[y][this.column + 1].char != "" && rightSquare instanceof Piece && rightSquare.team != this.team){
                moves.push([y, this.column + 1]);
            }

            // an-passant moves
            if (this.column - 1 >= 0 && leftAnPasSquare instanceof Pawn && leftAnPasSquare.canBePassanted && leftAnPasSquare.team != this.team && y >= 0 && y <= 7 && leftSquare.char == ""){
                moves.push([y, this.column - 1]);
            }
            if (this.column + 1 <= 7 && rightAnPasSquare instanceof Pawn && rightAnPasSquare.canBePassanted && rightAnPasSquare.team != this.team && y >= 0 && y <= 7 && rightSquare.char == ""){
                moves.push([y, this.column + 1]);
            }
        }
        return moves;
    }

    set firstMove(firstMove: boolean){
        this._isFirstMove = firstMove;
    }
    set canBePassanted(canBePassanted: boolean){
        this._canBePassanted = canBePassanted;
    }
    get firstMove(){
        return this._isFirstMove;
    }
    get canBePassanted(){
        return this._canBePassanted;
    }
}

// hasMoved needs to be changed in chessBoard.ts when the rook moves for the first time
// in promotion to rook, hasMoved needs to be set to true, so that the rook cannot castle
// on castling, the rook needs to be moved manualy (which is different from normal moves because its a "king" move)
class Rook extends Piece{
    private _hasMoved: boolean;

    public constructor(column: number, row: number, team: boolean){
        super(column, row, team);
        this._hasMoved = false;
        if (team){ //white rook 
            this.char = "R";
        }
        else{ //black rook
            this.char = "r";
        }
    }

    public GetMoveOptions(board: Square[][]): number[][]{
        let moves: number[][] = [];
        moves = moves.concat(this.GetStraightLineMoves(board, 1, 0)); //right
        moves = moves.concat(this.GetStraightLineMoves(board, -1, 0)); //left
        moves = moves.concat(this.GetStraightLineMoves(board, 0, 1)); //down
        moves = moves.concat(this.GetStraightLineMoves(board, 0, -1)); //up
        return moves;
    }

    set hasMoved(hasMoved: boolean){
        this._hasMoved = hasMoved;
    }
    get hasMoved(){
        return this._hasMoved;
    }
}

class Knight extends Piece{
    public constructor(column: number, row: number, team: boolean){
        super(column, row, team);
        if (team){ //white knight
            this.char = "N";
        }
        else{ //black knight
            this.char = "n";
        }
    }

    public GetMoveOptions(board: Square[][]): number[][]{
        let moves: number[][] = [];
        let knightMoves = [
            [2, 1],
            [2, -1],
            [-2, 1],
            [-2, -1],
            [1, 2],
            [1, -2],
            [-1, 2],
            [-1, -2],
        ];
        for (let [dx, dy] of knightMoves) {
            let newX = this.column + dx;
            let newY = this.row + dy;
            if (newX >= 0 && newX < 8 && newY >= 0 && newY < 8 && !(board[newY][newX] instanceof Piece && board[newY][newX].team === this.team)) {
                moves.push([newY, newX]);
            }
        }
        return moves;
    }
}

class Bishop extends Piece{
    public constructor(column: number, row: number, team: boolean){
        super(column, row, team);
        if (team){ //white bishop 
            this.char = "B";
        }
        else{ //black bishop
            this.char = "b";
        }
    }

    public GetMoveOptions(board: Square[][]): number[][]{
        let moves: number[][] = [];
        moves = moves.concat(this.GetStraightLineMoves(board, 1, 1)); //diagonal down-right
        moves = moves.concat(this.GetStraightLineMoves(board, -1, 1)); //diagonal down-left
        moves = moves.concat(this.GetStraightLineMoves(board, 1, -1)); //diagonal up-right
        moves = moves.concat(this.GetStraightLineMoves(board, -1, -1)); //diagonal up-left
        return moves;    
    }
}

class Queen extends Piece{
    public constructor(column: number, row: number, team: boolean){
        super(column, row, team);
        if (team){ //white queen
            this.char = "Q";
        }
        else{ //black queen
            this.char = "q";
        }
    }

    public GetMoveOptions(board: Square[][]): number[][]{
        let moves: number[][] = [];
        moves = moves.concat(this.GetStraightLineMoves(board, 1, 0)); //right
        moves = moves.concat(this.GetStraightLineMoves(board, -1, 0)); //left
        moves = moves.concat(this.GetStraightLineMoves(board, 0, 1)); //down
        moves = moves.concat(this.GetStraightLineMoves(board, 0, -1)); //up
        moves = moves.concat(this.GetStraightLineMoves(board, 1, 1)); //diagonal down-right
        moves = moves.concat(this.GetStraightLineMoves(board, -1, 1)); //diagonal down-left
        moves = moves.concat(this.GetStraightLineMoves(board, 1, -1)); //diagonal up-right
        moves = moves.concat(this.GetStraightLineMoves(board, -1, -1)); //diagonal up-left
        return moves;
    }
}

// hasMoved needs to be changed in chessBoard.ts when the king moves for the first time
class King extends Piece{
    private _hasMoved: boolean;

    public constructor(column: number, row: number, team: boolean){
        super(column, row, team);
        if (team){ //white king
            this.char = "K";
        }
        else{ //black king
            this.char = "k";
        }
        this._hasMoved = false;
    }

    set hasMoved(hasMoved: boolean){
        this._hasMoved = hasMoved;
    }
    get hasMoved(){
        return this._hasMoved;
    }


    public GetMoveOptions(board: Square[][], enemyPieces: Piece[]): number[][]{
        let moves: number[][] = [];
        
        // Regular king moves
        let kingMoves = [
            [1, 0], // down
            [-1, 0], // up
            [0, 1], // right
            [0, -1], // left
            [1, 1], // down-right
            [1, -1], // down-left
            [-1, 1], // up-right
            [-1, -1], // up-left
        ]

        for (let [dx, dy] of kingMoves) {
            let newX = this.column + dx;
            let newY = this.row + dy;
            if (newX >= 0 && newX < 8 && newY >= 0 && newY < 8 && !(board[newY][newX] instanceof Piece && board[newY][newX].team === this.team)) {
                moves.push([newY, newX]);
            }
        }


        // Castling moves
        if (!this.hasMoved && !board[this.row][this.column].IsSquareThreatened(enemyPieces, board)) {
            let rookQueenSide = board[this.row][0];
            let rookKingSide = board[this.row][7];
            
            // queenside castling
            if (rookQueenSide instanceof Rook && !rookQueenSide.hasMoved) {
                // checks if the squares between the king and the rook are empty
                if (board[this.row][1].char === "" && board[this.row][2].char === "" && board[this.row][3].char === "") {
                    // checks if the squares the king and rook move to are not threatened
                    if (!board[this.row][2].IsSquareThreatened(enemyPieces, board) && !board[this.row][3].IsSquareThreatened(enemyPieces, board)) {
                        moves.push([this.row, 2]); // queenside castling
                    }
                }

            }
            // kingside castling
            if (rookKingSide instanceof Rook && !rookKingSide.hasMoved) {
                // checks if the squares between the king and the rook are empty
                if (board[this.row][5].char === "" && board[this.row][6].char === "") {
                    // checks if the squares the king and rook move to are not threatened
                    if (!board[this.row][5].IsSquareThreatened(enemyPieces, board) && !board[this.row][6].IsSquareThreatened(enemyPieces, board)) {
                        moves.push([this.row, 6]);
                    }
                }
            }
        }

        return moves;
    }
}

export {Square , Piece, Pawn, Rook, Knight ,Bishop, Queen, King};