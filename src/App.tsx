import "./App.css";
import ShareScreenButton from "./components/shareScreenButton";
import PipVideoBoard from "./components/pipVideoBoard";
import { useState, useRef } from "react";

function App() {
  const [boardImage, setBoardImage] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canEvaluate, setCanEvaluate] = useState<boolean>(false);

  return (
    <main className="app-container">
      {/* Top Header */}
      <header className="app-header">
        <div className="brand-title">
          <div className="brand-icon">♞</div>
          <h1>
            Chess<span>Vision</span> AI
          </h1>
        </div>

        <div className={`status-pill ${isSharing ? "live" : ""}`}>
          <span className="status-dot" />
          {isSharing ? "Live Capture Active" : "Standby"}
        </div>
      </header>

      {/* Main Controls */}
      <ShareScreenButton
        videoRef={videoRef}
        streamRef={streamRef}
        canvasRef={canvasRef}
        setBoardImage={setBoardImage}
        setCanEvaluate={setCanEvaluate}
        isSharing={isSharing}
        setIsSharing={setIsSharing}
      />

      {/* Picture-in-Picture Evaluation Trigger */}
      <PipVideoBoard boardImage={boardImage} canEvaluate={canEvaluate} />

      {/* Live Detected Board Preview */}
      <div className={`board-preview-box ${boardImage ? "has-board" : ""}`}>
        {boardImage ? (
          <img src={boardImage} alt="Detected chessboard state" />
        ) : (
          <div className="preview-placeholder">
            <span>♜</span>
            <p>No board detected yet. Start screen sharing during a match.</p>
          </div>
        )}
      </div>

      {/* Quick-Start Guide */}
      <section className="guide-card">
        <h3>How To Use</h3>
        <ol className="guide-steps">
          <li>
            <strong>1. Enter a match:</strong> Open Chess.com and start a game.
          </li>
          <li>
            <strong>2. Select your side & share:</strong> Choose White or Black
            above, then click <strong>Start Screen Share</strong> on your turn.
          </li>
          <li>
            <strong>3. Pop out evaluation:</strong> Once your move is detected,
            click <strong>Launch Floating Evaluation (PiP)</strong> to overlay
            move classifications on your screen.
          </li>
        </ol>
      </section>
    </main>
  );
}

export default App;
