# Real-Time Chess Move Classifier

An end-to-end computer vision and chess engine application that captures live chess games from the user's screen, reconstructs board states into FEN notation, evaluates moves with Stockfish, and displays real-time move-quality badges in a floating Picture-in-Picture (PiP) overlay.

<!-- Drop a screen recording GIF of the live screen share + PiP overlay at src/assets/demo.gif (or update the path below) -->
![Demo Preview](src/assets/demo.gif)

---

## Key Features

- **Real-Time Screen Capture & PiP Overlay:** Captures browser or desktop frames every `500 ms` via React and renders move-classification badges directly onto a canvas-backed Picture-in-Picture window positioned alongside the live game.
- **Two-Stage Computer Vision Pipeline:** Decouples chessboard localization (Ultralytics YOLO) from square-level piece recognition (custom PyTorch CNN) for accurate board-to-FEN extraction.
- **Custom Playwright Dataset:** Generated screen-capture training data automatically with **Playwright** to train the board detector across board themes, layouts, and window sizes.
- **Zero-Disk-I/O In-Memory Inference:** Decodes uploaded frames directly from memory using NumPy and OpenCV without writing temporary image files to disk.
- **Stockfish Expected Points Evaluation:** Validates legal board transitions via `python-chess`, queries Stockfish before and after each move, and classifies moves into 7 categories (**Forced**, **Best**, **Excellent**, **Good**, **Inaccuracy**, **Mistake**, **Blunder**).
- **Interactive Controls:** Supports White/Black orientation toggling and an adjustable Stockfish search depth slider (depths `10–24`).

---

## System Architecture

```mermaid
flowchart LR
    A[Screen Capture UI<br/>React + TypeScript + Vite] -->|500 ms frame stream| B[FastAPI Backend<br/>fastApiServer/main.py]
    B --> C[Stage 1: Board Detection<br/>Ultralytics YOLO @ 640px]
    C -->|Cropped 400x400 RGB board| D[Stage 2: 8x8 Grid Slice<br/>OpenCV + NumPy]
    D -->|64 50x50 square crops| E[Stage 3: Piece Classifier<br/>ChessClassificationModel1]
    E -->|FEN string| F[Move Validation & Grading<br/>python-chess + Stockfish]
    F -->|Badge PNG + x,y coords| G[Picture-in-Picture Overlay]
```

### Pipeline Breakdown

1. **Frame Acquisition (`src/components/shareScreenButton.tsx`):** Streams screen-capture frames to `POST /uploadfile/` on the FastAPI backend every `500 ms`.
2. **Board Localization (Stage 1 — YOLO):** Runs `bestYoloWeights.pt` (`imgsz=640`) to detect the chessboard bounding box, crops out surrounding UI clutter, resizes to `400 × 400`, and converts `BGR → RGB` to match training data.
3. **Square Slicing & Piece Classification (Stage 2 — OpenCV & PyTorch):** Splits the board in memory into an $8 \times 8$ grid (64 square crops of `50 × 50` pixels), normalizes tensors to `[0, 1]`, and runs a batched forward pass through `ChessClassificationModel1` across 13 classes (`K, Q, R, B, N, P`, lowercase Black equivalents, and `Empty`) to assemble the FEN string.
4. **Move Validation & Grading (Stage 3 — `python-chess` & Stockfish):** Compares consecutive FEN strings (flipping board perspective when playing Black) to match the unique legal UCI move. Evaluates the position before and after the move with Stockfish (`set_turn_perspective(False)`), computes Expected Points loss, and maps the result to a classification badge.
5. **Visual Feedback (`src/components/pipVideoBoard.tsx`):** Fetches the classification PNG (`50 × 50`) and board-relative `(x, y)` coordinates from `GET /get_evaluation` and overlays them on the PiP board preview.

---

## Models & Datasets

| Component | Architecture | Dataset | Evaluation |
| :--- | :--- | :--- | :--- |
| **Board Detector** | **YOLO11n** (`bestYoloWeights.pt`, 2.58M params, 6.4 GFLOPs, `imgsz=640`) | Custom screen-capture dataset generated with **Playwright** (**3,456** screenshots — 2,940 train / 516 val, ~85/15 split) | **99.5%** mAP@50 · **99.5%** mAP@50–95 · **1.00** Precision / **1.00** Recall · **11.7 ms** inference (`14.4 ms` total w/ pre/post-processing, `batch=1` on GTX 1060 6GB) |
| **Piece Classifier** | `ChessClassificationModel1` — 2 Conv blocks (`3×3` conv + ReLU × 2 + `MaxPool2d(2)`, `hidden_units=12`) + linear head (`12×12×12 → 13`) | Kaggle Chess Positions Dataset (`100,000` labeled boards using FEN notation) | **100.0%** per-square accuracy (held-out Kaggle test split) |

### Input Alignment & Production Reliability

- **Eliminating Coordinate-Label Occlusion:** Moving board coordinates (`a–h`, `1–8`) *outside* the $8 \times 8$ board border removes pixel noise along the `a`-file and `1st` rank, aligning live square crops with the clean training distribution and yielding zero observed localization or FEN-parsing errors during live play.
- **Disabling Piece Animations:** Turning off piece-move animations prevents frames captured mid-slide from rendering a piece straddling two squares—eliminating ambiguous square states, false board-change detections, and transient FEN misclassifications.
- **State Integrity:** `python-chess` validates every extracted FEN transition against legal chess rules before querying Stockfish.

---

## Move Classification Logic

Stockfish centipawn (`cp`) evaluations are converted to Expected Points (win probability from `0` to `1`) from the moving player's perspective using:

$$W(\text{cp}) = 50 + 50 \left(\frac{2}{1 + e^{-0.00368208 \cdot \text{cp}}} - 1\right)$$

Move quality is determined by `loss = max(0.0, expected_points_before - expected_points_after)` (implemented in `fastApiServer/serverHelperFunction.py`):

| Classification | Condition |
| :--- | :--- |
| **Forced** | Both pre-move and post-move evaluations are forced mate |
| **Best** | `loss == 0` |
| **Excellent** | `0 < loss < 0.02` |
| **Good** | `0.02 ≤ loss < 0.05` |
| **Inaccuracy** | `0.05 ≤ loss < 0.10` |
| **Mistake** | `0.10 ≤ loss < 0.20` |
| **Blunder** | `loss ≥ 0.20` |

---

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/` | Basic server health check |
| `POST` | `/uploadfile/` | Accepts a frame (`UploadFile`), runs board detection + FEN extraction, updates board state, returns FEN, detected UCI move, base64 board crop, and target square |
| `POST` | `/can_evaluate/` | Checks whether a recent move is available for evaluation |
| `POST` | `/update_color/{isWhiteFromRequest}` | Sets player perspective (`true` = White, `false` = Black) |
| `POST` | `/update_stockfish_depth/{depth}` | Updates Stockfish search depth dynamically |
| `GET` | `/get_evaluation` | Runs Stockfish evaluation on the latest move and returns the base64 badge PNG with `(x, y)` coordinates scaled for a `400 × 400` board |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Computer Vision & Deep Learning** | PyTorch (`2.13.0`), Ultralytics YOLO (`8.4.114`), OpenCV (`5.0.0.93`), NumPy (`2.3.1`) |
| **Chess Logic & Engine** | `python-chess` (`chess==1.11.2`), Stockfish (`stockfish==5.2.0`) |
| **Backend API** | Python (`3.10–3.13`), FastAPI (`0.116.1`), Uvicorn (`0.35.0`), Pydantic (`2.11.7`) |
| **Frontend UI** | React, TypeScript, Vite, HTML5 Canvas, Picture-in-Picture API |
| **Data Collection & Training** | Playwright, Torchvision (`0.28.0`), Pandas (`2.3.1`), Pillow (`12.3.0`), Matplotlib (`3.11.1`) |

---

## Project Structure

```text
chessClassification/
├── ChessPieces/
├── fastApiServer/
│   ├── main.py                              # FastAPI server, model loading, & API routes
│   ├── serverHelperFunction.py              # FEN diffing, Expected Points scoring, & coordinates
│   └── stockfish-windows-x86-64-universal.exe
├── mlModels/
│   ├── boardDetector/
│   │   └── bestYoloWeights.pt               # Trained YOLO weights for chessboard localization
│   └── chessPieceClassification/
│       ├── modelDict/
│       │   └── chess_classification_model_2.pth # Trained ChessClassificationModel1 weights
│       ├── chessBoardDataset.py             # PyTorch Dataset loader for labeled board images
│       ├── chessClassificationModel.py      # CNN architecture (13 classes)
│       └── helperFunctions.py               # Board cropping & 8x8 square-to-FEN inference
├── MoveClassifications/
│   └── resizedImages/                       # 50x50 move-quality badge PNGs
├── public/
├── src/
│   ├── assets/
│   ├── classes/
│   ├── components/
│   │   ├── pipVideoBoard.tsx                # Picture-in-Picture canvas overlay
│   │   └── shareScreenButton.tsx            # Screen-capture stream & interval uploader
│   ├── App.css
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── requirements.txt                         # Runtime backend dependencies
├── requirements-training.txt                # Optional dataset/training dependencies
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites

- **Python 3.10–3.13** *(note: `pydantic==2.11.7` / `pydantic-core==2.33.2` does not have prebuilt wheels for Python 3.14)*
- **Node.js 18+**
- **Stockfish:** Included for Windows at `fastApiServer/stockfish-windows-x86-64-universal.exe`. On macOS or Linux, download the binary for your OS from [stockfishchess.org](https://stockfishchess.org/download/) and update `ENGINE_PATH` in `fastApiServer/main.py`.

### 1. Backend Setup

Clone the repository and install Python dependencies from the project root:

```bash
git clone https://github.com/AmitGreenstein/chessClassification.git
cd chessClassification

python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate

pip install -r requirements.txt
```

- *Optional (dataset & training scripts):* Run `pip install -r requirements-training.txt` to include `torchvision`, `matplotlib`, `pandas`, and `pillow`.
- *GPU acceleration (optional):* Users with NVIDIA GPUs can replace the default CPU `torch` wheel with the matching CUDA build from [pytorch.org](https://pytorch.org/get-started/locally/)—`fastApiServer/main.py` automatically selects `"cuda"` when available.

Start the FastAPI server **from the project root** so `mlModels` and `fastApiServer` imports resolve properly:

```bash
uvicorn fastApiServer.main:app --reload
```

The API listens on `http://127.0.0.1:8000` and initializes Stockfish at `depth=20` and `skill_level=20` until adjusted by the frontend slider.

### 2. Frontend Setup

In a second terminal at the project root:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Usage

1. In your chess platform's board settings, set **board coordinates to Outside** and **disable piece animations** for clean frame captures.
2. Open the app at `http://localhost:5173` alongside your live chess game.
3. Choose your playing color (**White** or **Black**) and adjust the **Stockfish depth** slider (`10–24`; frontend defaults to `16`).
4. Click **Share Screen** and select the tab or window showing the chessboard.
5. Open the **Picture-in-Picture** overlay to see live move-quality badges as each move is played.

---

## Future Improvements

- **Model Quantization (ONNX / TensorRT):** Export YOLO and `ChessClassificationModel1` to lower per-frame inference latency.
- **Multi-Frame Move Voting:** Add short temporal smoothing to handle any transient capture jitter or browser scaling artifacts.
- **Post-Game PGN & Accuracy Report:** Export analyzed games as annotated PGN files with per-player accuracy summaries.
- **Cross-Platform Engine Config:** Read `ENGINE_PATH` from an environment variable with automatic OS fallback.
