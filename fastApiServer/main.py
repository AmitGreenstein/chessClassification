from fastapi import FastAPI, HTTPException, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import cv2
import numpy as np
import torch
from ultralytics import YOLO
from mlModels.chessPieceClassification.chessClassificationModel import ChessClassificationModel1
from mlModels.chessPieceClassification.helperFunctions import get_board_from_image
from fastApiServer.serverHelperFunction import get_move, get_new_fen, get_move_position, get_move_classification, image_to_base64, square_to_coordinates, flip_board_fen, change_turn
from pathlib import Path
import chess
import chess.engine
from stockfish import Stockfish
import sys

# Add C:\Users\User\Desktop\projects\chessClassification to Python path
sys.path.append(str(Path(__file__).resolve().parent.parent))

project_root = Path(__file__).resolve().parent.parent

app = FastAPI()

# middleware for React dev URLs
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the board finder model
board_model = YOLO(project_root / "mlModels" / "boardDetector" / "bestYoloWeights.pt")

# Load the chess piece classification model
class_names = sorted(['K', 'k', 'Q', 'q', 'R', 'r', 'B', 'b', 'N', 'n', 'P', 'p', 'Empty'])
device = "cuda" if torch.cuda.is_available() else "cpu"
FEN_MODEL_PATH = Path(project_root / "mlModels" / "chessPieceClassification" / "modelDict" / "chess_classification_model_2.pth")

fen_model = ChessClassificationModel1(
    input_shape=3,
    hidden_units=12,
    output_shape=len(class_names)
).to(device)
fen_model.load_state_dict(
    torch.load(f=FEN_MODEL_PATH, map_location=device, weights_only=True)
)


# Load the chess engine
ENGINE_PATH = str(project_root / "fastApiServer" / "stockfish-windows-x86-64-universal.exe")
#engine = chess.engine.SimpleEngine.popen_uci(ENGINE_PATH)
stockfish = Stockfish(ENGINE_PATH)
stockfish.set_depth(20)
stockfish.set_skill_level(20)
stockfish.set_turn_perspective(False)

# Initalize an empty chess board
board_initialized = False
past_board = chess.Board()
board = chess.Board()
recent_move = None
recent_move_position = None
isWhite = True  # True for white, False for black
board_changed = None
past_move_classification = None  # Initialize move_classification variable

async def update_fen_using_image(file, class_names, board_model, fen_model, device):
    """
    Get the FEN notation of a chess board from an image.

    Args:
        file (UploadFile): The uploaded image file.
        class_names (list): List of class names for chess pieces.
        board_model (YOLO): The YOLO model for board detection.
        fen_model (ChessClassificationModel1): The model for piece classification.
        device (str): The device to run the models on.
    """
    global board
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    detected_board_fen, cropped_b64 = get_board_from_image(img, class_names=class_names, board_model=board_model, fen_model=fen_model, device=device)
    if not detected_board_fen or detected_board_fen == "No image provided":
        return None, None
    return get_new_fen(board.fen(), detected_board_fen), cropped_b64


@app.get("/")
def root():
    return {"Hello": "World"}

@app.post("/uploadfile/")
async def upload_file(file: UploadFile = File(...)):
    global board_initialized, past_board, board, recent_move, recent_move_position, board_changed, isWhite
    new_fen, cropped_b64 = await update_fen_using_image(file, class_names, board_model, fen_model, device)

    if new_fen is None:
        raise HTTPException(status_code=400, detail="No valid board detected in the image.")

    # flip the board if the player is black
    if not isWhite:
        new_fen = flip_board_fen(new_fen)
    
    move = get_move(board.fen(), new_fen)

    # if first glance at board, set the position
    if move is None and recent_move_position is None:
        if not board_initialized:
            if not isWhite:
                new_fen = change_turn(new_fen)
            board_initialized = True
            board_changed = False
            board = chess.Board(new_fen)
            past_board = chess.Board(new_fen)
        

    # if a move was detected, update the board state
    if move is not None:
        past_board = board.copy()  # Save the current board state before making the move
        board.push_uci(move)
        recent_move = move
        recent_move_position = get_move_position(move)
        board_changed = True
    else:
        board_changed = False
    
    return {"fen" : board.fen(), "move": move, "board_image" : f"data:image/jpeg;base64,{cropped_b64}", "recent_move_position" : recent_move_position}

@app.post("/can_evaluate/")
def can_evaluate():
    global recent_move_position
    if recent_move_position is not None:
        return {"can_evaluate": True}
    else:
        return {"can_evaluate": False}

@app.post("/update_color/{isWhiteFromRequest}")
def update_color(isWhiteFromRequest: bool):
    global isWhite
    isWhite = isWhiteFromRequest
    return {"isWhite": isWhite}

@app.post("/update_stockfish_depth/{depth}")
def update_stockfish_depth(depth: int):
    global stockfish
    stockfish.set_depth(depth)
    return {"depth" : depth}
    

@app.get("/get_evaluation")
def get_evaluation():
    global past_board, recent_move, recent_move_position, stockfish, isWhite, board_changed, past_move_classification
    if recent_move_position is None or board is None or stockfish is None or past_board is None or board_changed is None:
        raise HTTPException(status_code=400, detail="Cannot evaluate without a recent move and a valid board state.")

    if board_changed:
        move_classification = get_move_classification(recent_move, isWhite, past_board, stockfish)
        past_move_classification = move_classification
    else:
        move_classification = past_move_classification
    image_path = str(project_root / "MoveClassifications" / "resizedImages" / f"{move_classification}_50x.png")
    x, y = square_to_coordinates(recent_move_position, 400, isWhite)  # Assuming the board image is 400x400 pixels
    return {"move_classification_picture" : image_to_base64(image_path), "x_position" : x, "y_position" : y}
    