import math
import chess
import base64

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

def get_difference_in_evaluation(move, isWhite, board, stockfish):
    """
    Calculate the difference in evaluation before and after making a move.
    """
    if board is None or stockfish is None:
        return None

    # Get the current evaluation before making the move
    stockfish.set_fen_position(board.fen())
    evaluation = stockfish.get_evaluation()
    expected_points = get_expected_points(evaluation, isWhite)

    # Making the move on a copy of the board to evaluate the new position
    future_board = board.copy()
    future_board.push_uci(move)

    # Get the evaluation after making the move
    stockfish.set_fen_position(future_board.fen())
    future_evaluation = stockfish.get_evaluation()
    future_expected_points = get_expected_points(future_evaluation, isWhite)

    if future_expected_points is None or expected_points is None:
        return None

    return abs(future_expected_points - expected_points)
  
def get_move_classification(move, isWhite, board, stockfish):
    """
    Classify the move based on its evaluation difference.
    """
    stockfish.set_fen_position(board.fen())
    evaluation = stockfish.get_evaluation()
    future_board = board.copy()
    future_board.push_uci(move)
    stockfish.set_fen_position(future_board.fen())
    future_evaluation = stockfish.get_evaluation()

    if evaluation['type'] == 'mate' and future_evaluation['type'] == 'mate':
        return "forced"

    difference = get_difference_in_evaluation(move, isWhite, board, stockfish)
    
    if difference is None:
        return None

    if difference == 0:
        return "best"
    elif difference < 0.02:
        return "excellent"
    elif difference < 0.05:
        return "good"
    elif difference < 0.1:  
        return "inaccuracy"
    elif difference < 0.2:
        return "mistake"
    else:
        return "Blunder"

def image_to_base64(image_path):
    """
    Convert an image to a base64-encoded string.
    Args:
        image (PIL.Image): The image to convert.
    Returns:
        str: The base64-encoded string representation of the image.
    """
    with open(image_path, "rb") as image_file:
        encoded_bytes = base64.b64encode(image_file.read())
        return encoded_bytes.decode("utf-8")