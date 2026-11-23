from fastapi import FastAPI, HTTPException, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import cv2
import numpy as np
import torch
from ultralytics import YOLO
from mlModels.chessPieceClassification.chessClassificationModel import ChessClassificationModel1
from mlModels.chessPieceClassification.helperFunctions import get_board_from_image
from fastApiServer.serverHelperFunction import get_move, get_new_fen
from pathlib import Path
import chess
import chess.engine
from stockfish import Stockfish
import sys

# Add C:\Users\User\Desktop\projects\chessClassification to Python path
sys.path.append(str(Path(__file__).resolve().parent.parent))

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
board_model = YOLO(r"C:\Users\User\Desktop\projects\chessClassification\mlModels\boardDetector\bestYoloWeights.pt")

# Load the chess piece classification model
class_names = sorted(['K', 'k', 'Q', 'q', 'R', 'r', 'B', 'b', 'N', 'n', 'P', 'p', 'Empty'])
device = "cuda" if torch.cuda.is_available() else "cpu"
FEN_MODEL_PATH = Path(r"C:\Users\User\Desktop\projects\test_Playwright\ChessPiecePrediction\modelDict\chess_classification_model_2.pth")
fen_model = ChessClassificationModel1(
    input_shape=3,
    hidden_units=12,
    output_shape=len(class_names)
).to(device)
fen_model.load_state_dict(
    torch.load(f=FEN_MODEL_PATH, map_location=device, weights_only=True)
)


# Load the chess engine
ENGINE_PATH = r"C:\Users\User\Desktop\projects\chessClassification\fastApiServer\stockfish-windows-x86-64-universal.exe"
#engine = chess.engine.SimpleEngine.popen_uci(ENGINE_PATH)
stockfish = Stockfish(ENGINE_PATH)
stockfish.set_depth(20)
stockfish.set_skill_level(20)

# Initalize an empty chess board
board = chess.Board()

# class Item(BaseModel):
#     text: str
#     is_done: bool = False

# items = []

@app.get("/")
def root():
    return {"Hello": "World"}

@app.post("/uploadfile/")
async def upload_file(file: UploadFile = File(...)):
    global board
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    detected_board_fen = get_board_from_image(img, class_names=class_names, board_model=board_model, fen_model=fen_model, device=device)
    if not detected_board_fen or detected_board_fen == "No image provided":
        raise HTTPException(status_code=400, detail="Could not detect a valid chess board in the image.")
    new_fen = get_new_fen(board.fen(), detected_board_fen)
    board = chess.Board(new_fen)
    return {"fen" : board.fen()}

# Update the board state with a new FEN notation
@app.post("/set_board/{board_fen}")
def set_board(board_fen: str):
    global board
    board = chess.Board(board_fen)
    return {"fen": board.fen()}

@app.post("/update_board/{fen_notation}")
def update_board(fen_notation: str):
    global board
    move = get_move(board.fen(), fen_notation)
    if move is None:
        raise HTTPException(status_code=400, detail="Invalid move or no move made.")
    board.push_uci(move)
    return {"fen": board.fen(), "move": move}

@app.get("/get_evaluation")
def get_evaluation():
    global board
    global stockfish
    stockfish.set_fen_position(board.fen())
    evaluation = stockfish.get_evaluation()
    return {"evaluation": evaluation}
    


# @app.post("/items")
# def create_item(item: Item):
#     items.append(item)
#     return items


# @app.get("/items", response_model=list[Item])
# def list_items(limit: int = 10):
#     return items[:limit]


# @app.get("/items/{item_id}", response_model=Item)
# def get_item(item_id: int) -> Item:
#     if item_id < len(items):
#         return items[item_id]
#     else:
#         raise HTTPException(status_code=404, detail=f"Item {item_id} not found")