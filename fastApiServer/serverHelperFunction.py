import math
import chess
import base64

def change_turn(fen):
    split_fen = fen.split(' ')

    # change the active color
    split_fen[1] = 'b' if split_fen[1] == 'w' else 'w'
    
    return ' '.join(split_fen)

def flip_board_fen(fen):
    """
    Flip the FEN notation to represent the board from the opposite perspective.
    """
    split_fen = fen.split(' ')
    board_fen = split_fen[0]
    flipped_board_fen = '/'.join(reversed(board_fen.split('/')))
    
    # Flip piece colors
    flipped_board_fen = '/'.join([row[::-1] for row in flipped_board_fen.split('/')])
    
    # Update the active color
    active_color = split_fen[1]
    
    # Keep castling rights and en passant target square unchanged
    castling_rights = split_fen[2]
    en_passant_target = split_fen[3]
    
    # Keep halfmove clock and fullmove number unchanged
    halfmove_clock = split_fen[4]
    fullmove_number = split_fen[5]
    
    flipped_fen = f"{flipped_board_fen} {active_color} {castling_rights} {en_passant_target} {halfmove_clock} {fullmove_number}"
    
    return flipped_fen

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
  
def get_move_classification(move, isWhite, board, stockfish):
    """
    Classify the move based on its evaluation difference.
    """

    if board is None or stockfish is None:
        return None

    # The player who made the move
    mover_is_white = board.turn == chess.WHITE

    # Evaluate BEFORE the move
    stockfish.set_fen_position(board.fen())
    evaluation = stockfish.get_evaluation()

    # Evaluate AFTER the move
    future_board = board.copy()
    future_board.push_uci(move)

    stockfish.set_fen_position(future_board.fen())
    future_evaluation = stockfish.get_evaluation()

    # Debugging
    print("Player is white:", mover_is_white)
    print("Evaluation before:", evaluation)
    print("Evaluation after:", future_evaluation)

    if evaluation['type'] == 'mate' and future_evaluation['type'] == 'mate':
        return "forced"

    # Both evaluations are now from White's perspective
    expected_points = get_expected_points(evaluation, mover_is_white)
    future_expected_points = get_expected_points(future_evaluation, mover_is_white)

    if expected_points is None or future_expected_points is None:
        return None

    loss = max(0.0, expected_points - future_expected_points)

    print("Expected points before:", expected_points)
    print("Expected points after:", future_expected_points)
    print("Loss:", loss)

    if loss == 0:
        return "best"
    elif loss < 0.02:
        return "excellent"
    elif loss < 0.05:
        return "good"
    elif loss < 0.1:
        return "inaccuracy"
    elif loss < 0.2:
        return "mistake"
    else:
        return "blunder"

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

def square_to_coordinates(square_index, image_width, is_white):
    """
    Convert a square index (0-63) to chessboard coordinates (e.g., 'e4').
    Args:
        square_index (int): The index of the square (0-63).
        image_width (int): The width of the image.
        is_white (bool): Whether the player is white.
    Returns:
        str: The chessboard coordinates corresponding to the square index.
    """
    rank = square_index // 8  # 0 (rank 1) to 7 (rank 8)
    file = square_index % 8   # 0 (file a) to 7 (file h)

    if is_white:
        row = 7 - rank
        col = file
    else:
        row = rank
        col = 7 - file

    square_length = image_width / 8
    x = (col + 0.55) * square_length
    y = (row - 0.05) * square_length

    return (x, y)