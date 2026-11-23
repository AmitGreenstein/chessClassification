import chess

def get_move(past_fen, current_fen):
    """
    Get the move made between two FEN positions.

    Args:
        past_fen (str): The FEN string of the previous board position.
        current_fen (str): The FEN string of the current board position.

    Returns:
        str: The move made in UCI format, or None if no move was made.
    """
    past_board = chess.Board(past_fen)
    current_board = chess.Board(current_fen)

    # Generate all legal moves from the past position
    legal_moves = list(past_board.legal_moves)

    # Check which move leads to the current position
    for move in legal_moves:
        past_board.push(move)
        if past_board.fen() == current_fen:
            return move.uci()  # Return the move in UCI format
        past_board.pop()  # Undo the move

    return None  # No valid move found

def get_new_fen(past_fen, board_fen):
    """
    Update the FEN notation with a new board state.
    """
    split_fen = past_fen.split(' ')
    split_fen[0] = board_fen
    new_fen = ' '.join(split_fen)
    return new_fen