import math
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
    target_board_fen = current_fen.split(' ')[0]

    # Check which move leads to the current position
    for move in past_board.legal_moves:
        past_board.push(move)
        if past_board.board_fen() == target_board_fen:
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


def get_move_position(move):
    # Get the square index from the move
    square = chess.parse_square(move[2:4])
    return square

def get_expected_points_from_mate(evaluation, isWhite):
    if evaluation['type'] == 'mate':
            if isWhite:
                if evaluation['value'] > 0:
                    return 1
                else:
                    return 0
            else:
                if evaluation['value'] < 0:
                    return 1
                else:
                    return 0

def get_expected_points(evaluation, isWhite):
    if evaluation['type'] == 'mate':
        return get_expected_points_from_mate(evaluation, isWhite)

    cp = evaluation['value']
    if isWhite:
        return get_win_precentage(cp) / 100
    
    return get_win_precentage(-cp) / 100

def get_win_precentage(cp: float):
    """
    Calculate the expected win percentage based on centipawn evaluation.
    Args:
        cp (float): The centipawn evaluation.
    """
    return 50 + 50 * (2 / (1 + math.exp(-0.00368208 * cp)) - 1)

def get_difference_in_evaluation(move, isWhite):
    global board, recent_move_position, stockfish
    if recent_move_position is None:
        raise None
    
    stockfish.set_fen_position(board.fen())
    evaluation = stockfish.get_evaluation()

    if evaluation['type'] == 'mate':
        evaluation = get_expected_points_from_mate(evaluation, isWhite)
    else:
        evaluation = evaluation['value']

    future_board = board.copy()
    future_board.push_uci(move)
    stockfish.set_fen_position(future_board.fen())
    future_evaluation = stockfish.get_evaluation()


    return abs(future_evaluation['value'] - evaluation['value'])
    
    
