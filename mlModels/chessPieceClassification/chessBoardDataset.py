import torch
from torch import nn
import torchvision
from torchvision import transforms, utils
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from torch.utils.data import DataLoader
import zipfile
from pathlib import Path
import os
from PIL import Image
import csv
import signal
from helperFunctions import board_to_squares

class BoardPicturesDataset(torch.utils.data.Dataset):
  def __init__(self,
               csv_path: str,
               img_dir: str,
               class_to_idx: dict,
               transform: torch.nn.Module = None):
    self.img_labels = pd.read_csv(csv_path)
    self.img_dir = img_dir
    self.transform = transform
    self.class_to_idx = class_to_idx

  def __len__(self):
    return len(self.img_labels)

  def __getitem__(self, index: int):
    img_name = self.img_labels.iloc[index, 0] # it's like FEN.jpeg
    board_fen = self.img_labels.iloc[index, 1] # the fen of the board

    # Creates the correct image path
    img_path = self.img_dir / img_name

    # Converting the board picture into a numpy array
    img = Image.open(img_path)
    img_as_array = np.asarray(img)

    # Getting all the squares from the board
    squares, labels = board_to_squares(img_as_array, str(board_fen))

    # Turning the squares into a tensor
    squares = (torch.from_numpy(squares).permute(0, 3, 1, 2)).to(torch.float32) / 255.0 # making the squares floats from 0 to 1 and transforming [ H, W, Color Channels] -> [Color Channels, H , W]
    label_indices = np.array([self.class_to_idx[lbl] for lbl in labels])

    return squares, label_indices
