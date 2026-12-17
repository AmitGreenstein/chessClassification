import { useState, useEffect } from "react";

interface Props {
  videoRef: { current: HTMLVideoElement | null };
  streamRef: { current: MediaStream | null };
  canvasRef: { current: HTMLCanvasElement | null };
  setBoardImage: React.Dispatch<React.SetStateAction<string | null>>;
  setCanEvaluate: React.Dispatch<React.SetStateAction<boolean>>;
  isSharing: boolean;
  setIsSharing: React.Dispatch<React.SetStateAction<boolean>>;
}

function ShareScreenButton({
  videoRef,
  streamRef,
  canvasRef,
  setBoardImage,
  setCanEvaluate,
  isSharing,
  setIsSharing,
}: Props) {
  const [selectedColor, setSelectedColor] = useState("white");
  const [stockfishDepth, setStockfishDepth] = useState(16);
  const SCREENSHOT_INTERVAL = 500;

  const MIN_DEPTH = 10;
  const MAX_DEPTH = 24;
  const depthPercent =
    ((stockfishDepth - MIN_DEPTH) / (MAX_DEPTH - MIN_DEPTH)) * 100;

  type DisplayTrackConstraints = MediaTrackConstraints & {
    cursor?: "always" | "motion" | "never";
  };

  const handleStartSharing = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: "never",
        } as DisplayTrackConstraints,
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsSharing(true);

      stream.getVideoTracks()[0].onended = () => {
        stopScreenShare();
      };
    } catch (error) {
      console.error("Screen share cancelled or failed:", error);
    }
  };

  const stopScreenShare = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsSharing(false);
  };

  const handleTakeScreenshot = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || video.videoWidth === 0) {
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob) return;
        const formData = new FormData();
        formData.append("file", blob, `screen-${Date.now()}.jpg`);

        const response = await fetch("http://localhost:8000/uploadfile/", {
          method: "POST",
          body: formData,
        });
        console.log("Captured screenshot blob:", blob.size, "bytes");
        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }
        const data = await response.json();
        data.fen && console.log("Updated FEN from server:", data.fen);
        data.board_image && setBoardImage(data.board_image);
        if (
          data.recent_move_position !== null &&
          data.recent_move_position !== undefined
        ) {
          setCanEvaluate(true);
        }
      },
      "image/jpeg",
      0.8,
    );
  };

  const updateUserTeam = async (color: string) => {
    setSelectedColor(color);
    const team = color === "white";
    await fetch(`http://localhost:8000/update_color/${team}`, {
      method: "POST",
    });
  };

  const commitStockfishDepth = async (depth: number) => {
    await fetch(`http://localhost:8000/update_stockfish_depth/${depth}`, {
      method: "POST",
    });
  };

  useEffect(() => {
    if (!isSharing) return;

    const interval = setInterval(() => {
      handleTakeScreenshot();
    }, SCREENSHOT_INTERVAL);

    return () => clearInterval(interval);
  }, [isSharing]);

  useEffect(() => {
    return () => stopScreenShare();
  }, []);

  return (
    <div className="controls-grid">
      <div className="control-group">
        <span className="control-label">Screen Capture</span>
        <div>
          {!isSharing ? (
            <button className="btn btn-gold" onClick={handleStartSharing}>
              <span>▶</span> Start Screen Share
            </button>
          ) : (
            <button className="btn btn-danger" onClick={stopScreenShare}>
              <span>■</span> Stop Sharing
            </button>
          )}
        </div>
      </div>

      <div className="control-group">
        <span className="control-label">Playing As</span>
        <div className="team-toggle" role="group" aria-label="Piece color">
          <button
            type="button"
            className={`team-btn ${selectedColor === "white" ? "active" : ""}`}
            onClick={() => updateUserTeam("white")}
          >
            ♔ White
          </button>
          <button
            type="button"
            className={`team-btn ${selectedColor === "black" ? "active" : ""}`}
            onClick={() => updateUserTeam("black")}
          >
            ♚ Black
          </button>
        </div>
      </div>

      {/* Stockfish Depth Control */}
      <div className="control-group full-width">
        <div className="slider-header">
          <label htmlFor="stockfish_depth" className="control-label">
            Stockfish Engine Depth
          </label>
          <span className="depth-badge">Depth {stockfishDepth}</span>
        </div>

        <input
          type="range"
          id="stockfish_depth"
          className="depth-slider"
          min={MIN_DEPTH}
          max={MAX_DEPTH}
          value={stockfishDepth}
          onChange={(e) => setStockfishDepth(Number(e.target.value))}
          onMouseUp={() => commitStockfishDepth(stockfishDepth)}
          onTouchEnd={() => commitStockfishDepth(stockfishDepth)}
          onKeyUp={() => commitStockfishDepth(stockfishDepth)}
          style={{
            background: `linear-gradient(to right, var(--gold-primary) 0%, var(--gold-primary) ${depthPercent}%, #2a2a32 ${depthPercent}%, #2a2a32 100%)`,
          }}
        />

        <div className="slider-scale">
          <span>10 (Fast)</span>
          <span>16 (Balanced)</span>
          <span>24 (Deep)</span>
        </div>
      </div>

      {/* Hidden capture elements */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "1px",
          height: "1px",
          opacity: 0.01,
          pointerEvents: "none",
        }}
      />
      <canvas id="videoCanvas" ref={canvasRef} style={{ display: "none" }} />
    </div>
  );
}

export default ShareScreenButton;
