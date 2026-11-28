import numpy as np
from pathlib import Path
from mlModels.chessPieceClassification.chessClassificationModel import ChessClassificationModel1
from ultralytics import YOLO
import torch
import cv2
import base64

def Board_to_FEN(board):
  """
  takes a 2D array and creates the appropriate FEN notation
  """
  FEN_notation = ""
  for line in board:
    count = 0
    for char in line:
      if char == 'Empty':
        count += 1
      else:
        if count != 0:
          FEN_notation += str(count)
          count = 0
        FEN_notation += char
    if count != 0:
      FEN_notation += str(count)
    FEN_notation += '/'
  return FEN_notation[:-1]

def FEN_To_Board(FEN_notation):
  """
  takes FEN notation and creates a board in the form of a 2D array
  """
  board = []
  lines = FEN_notation.split('/')

  # creating the board
  for line in lines:
    new_line = []
    for char in line:
      if char.isdigit():
        for i in range(int(char)):
          new_line.append('Empty')
      else:
        new_line.append(char)
    board.append(new_line)

  return board

def Position_in_board_o_coordinates(row, column, height, width):
  """
  takes the position of a square in the board and returns the coordinates of the top left corner of the square in the image
  """
  rowCord = row * (height / 8)
  columnCord = column * (width / 8)
  return int(rowCord), int(columnCord)

def board_to_squares(img_array, FEN_notation_of_board = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR"):
  """
  Returns an numpy array of length 64 containing square_img_array and a numpy array of length 64 containing the piece char
  """
  board = FEN_To_Board(FEN_notation_of_board)
  height, width = img_array.shape[0], img_array.shape[1]
  sq_h = int(height / 8)
  sq_w = int(width / 8)
  squares = []
  pieces = []

  for row in range(8):
    for column in range(8):
      # Get row and column coordinates
      rowCord, columnCord = Position_in_board_o_coordinates(row, column, height, width)

      # Get the class for classification
      char = board[row][column]

      # Slice dynamically using the actual square size
      square_crop = img_array[rowCord : rowCord + sq_h, columnCord : columnCord + sq_w]

      squares.append(square_crop)
      pieces.append(char)

  return np.array(squares), np.array(pieces)

def get_board_from_image(img_array: np.ndarray | None,class_names: list, board_model: YOLO, fen_model: ChessClassificationModel1, device: str = "cpu"):
  """
  Takes an image of a screen with chess.com and returns the FEN notation of the board as well as a base64 representation of the board
  """
  if img_array is None:
    return "No image provided"
  
  board = []
  fen_model.eval()
  results = board_model.predict(source=img_array, imgsz=640, device=0 if device == "cuda" else "cpu")

  for result in results:
    original_img = result.orig_img  # BGR format
    boxes = result.boxes

    if boxes is not None and len(boxes) > 0:
      # Get the coordinates of the bounding box
      x1, y1, x2, y2 = boxes.xyxy[0].cpu().int().tolist()

      # Crop the original image using the bounding box coordinates
      cropped_board = original_img[y1:y2, x1:x2]

      # Encode cropped BGR image to JPEG -> Base64
      _, buffer = cv2.imencode(".jpg", cropped_board)
      cropped_base64 = base64.b64encode(buffer).decode("utf-8")

      # Resize properly with OpenCV and convert BGR -> RGB to match PIL training data
      resized_board = cv2.resize(cropped_board, (400, 400), interpolation=cv2.INTER_AREA)
      rgb_board = cv2.cvtColor(resized_board, cv2.COLOR_BGR2RGB)

      # Get the squares from the board and turn them into a tensor
      with torch.inference_mode():
        squares, _ = board_to_squares(rgb_board)
        squares_tensor = (
            torch.from_numpy(squares).permute(0, 3, 1, 2).to(torch.float32) / 255.0
        ).to(device)

        # Get the predictions from the model
        loaded_model_preds = fen_model(squares_tensor)
        predicted_classes = [class_names[i] for i in loaded_model_preds.argmax(dim=1)]

      # Create the board from the predicted classes
      for i in range(8):
        board.append(predicted_classes[i * 8 : (i + 1) * 8])

      # Return the FEN notation of the board
      return Board_to_FEN(board), cropped_base64
  else:
    return None, None  # No bounding boxes detected
        

