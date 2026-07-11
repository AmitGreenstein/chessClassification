class Square{
    private _char: string = "";
    private _xPos: number;
    private _yPos: number;

    public constructor(xPos: number, yPos: number){
        this._xPos = xPos;
        this._yPos = yPos;
    }

    set char(char: string){
        this._char = char;
    }
    set xPos(xPos: number){
        this._xPos = xPos;
    }
    set yPos(yPos: number){
        this._yPos = yPos;
    }
    get char(){
        return this._char;
    }
    get xPos(){
        return this._xPos;
    }
    get yPos(){
        return this._yPos;
    }
}

class Piece extends Square{
    
    private _team: boolean; //True for white, False for black

    public constructor(xPos: number, yPos: number, team: boolean){
        super(xPos, yPos);
        this._team = team;
    }

    
    set team(team: boolean){
        this._team = team;
    }
    
    get team(){
        return this._team;
    }

}

class Pawn extends Piece{
    private _isFirstMove: boolean;

    public constructor(xPos: number, yPos: number, team: boolean){
        // white pawn
        if (team){
            super(xPos, yPos, team);
            this.char = "P";
        }
        else{ //black pawn
            super(xPos, yPos, team);
            this.char = "p";
        }
        this._isFirstMove = true;
    }

    public GetMoveOptions(board: Square[][]){
        // non attacking moves
        if (this.firstMove){
            this.firstMove = false;
            return [[this.yPos + (this.team ? -1 : 1), this.xPos], [this.yPos + (this.team ? -2 : 2), this.xPos]];
        }

        this.firstMove = false;
        let moves = [];
        let y = this.yPos + (this.team ? -1 : 1);
        let leftSquare = board[y][this.xPos - 1];
        let rightSquare = board[y][this.xPos + 1];
        if (y >= 0 && y <= 7){
            // regular move
            moves.push([y, this.xPos]);

             // attacking moves
            if (this.xPos - 1 >= 0 && board[y][this.xPos - 1].char != "" && leftSquare instanceof Piece && leftSquare.team != this.team){
                moves.push([y, this.xPos - 1]);
            }
            if (this.xPos + 1 <= 7 && board[y][this.xPos + 1].char != "" && rightSquare instanceof Piece && rightSquare.team != this.team){
                moves.push([y, this.xPos + 1]);
            }
        }
        return moves;

    }

    set firstMove(firstMove: boolean){
        this._isFirstMove = firstMove;
    }
    get firstMove(){
        return this._isFirstMove;
    }
}

export {Square , Piece, Pawn};