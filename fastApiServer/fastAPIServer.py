from fastapi import FastAPI, HTTPException, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import cv2
import numpy as np
import torch
from ultralytics import YOLO
from mlModels.chessPieceClassification.chessClassificationModel import ChessClassificationModel1
from mlModels.chessPieceClassification.helperFunctions import get_board_from_image
from pathlib import Path

app = FastAPI()

# middleware for React dev URLs
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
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


# class Item(BaseModel):
#     text: str
#     is_done: bool = False

# items = []

@app.get("/")
def root():
    return {"Hello": "World"}

@app.post("/uploadfile/")
async def upload_file(file: UploadFile = File(...)):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    get_board_from_image(img, class_names=class_names, board_model=board_model, fen_model=fen_model, device=device)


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