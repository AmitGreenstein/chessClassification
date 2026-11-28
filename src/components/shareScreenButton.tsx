import { useState, useRef, useEffect } from "react";

function ShareScreenButton() {
  const [boardImage, setBoardImage] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [screenshots, setScreenshots] = useState([]);
  const SCREENSHOT_INTERVAL = 5000; // 5 seconds

  // screenshot refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // move evaluation refs
  const evaluationCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleStartSharing = async () => {
    try {
      // Start screen sharing
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      // Set the stream to the video element
      streamRef.current = stream;

      // Set the video element's srcObject to the stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsSharing(true);

      // Cancel the screen sharing when the user stops sharing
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

    // escape if video or canvas is not available or if the video isnt loaded
    if (!video || !canvas || video.videoWidth === 0) {
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert directly to a file Blob and send to your API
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
        // 3. Unpack the JSON dictionary returned by FastAPI
        const data = await response.json();
        data.fen && console.log("Updated FEN from server:", data.fen);
        data.board_image && setBoardImage(data.board_image);
      },
      "image/jpeg",
      0.8,
    );
  };
  const handleVideoPip = async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (error) {
      console.error("Error entering Picture-in-Picture mode:", error);
    }
  };

  // Take screenshots at regular intervals while sharing
  useEffect(() => {
    // check if the user is sharing the screen, if not, stop the screen share
    if (!isSharing) {
      return;
    }

    const interval = setInterval(() => {
      handleTakeScreenshot();
    }, SCREENSHOT_INTERVAL);

    return () => clearInterval(interval);
  }, [isSharing]);

  useEffect(() => {
    if (!boardImage || !evaluationCanvasRef.current) return;

    const canvas = evaluationCanvasRef.current;
    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      // Match canvas resolution to the cropped board image
      canvas.width = img.width;
      canvas.height = img.height;

      // Paint the Base64 board image onto the canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);

      // 3. Paint custom overlays on top (e.g., highlighting a move)
      /*if (bestMove && bestMove.length >= 4) {
        drawMoveOverlay(ctx, bestMove, canvas.width, canvas.height);
      }*/
    };

    // Assigning the Base64 string directly works natively
    img.src = boardImage;
  }, [boardImage]);

  // Cleanup on unmount
  useEffect(() => {
    return () => stopScreenShare();
  }, []);

  return (
    <>
      <div>
        {!isSharing ? (
          <button onClick={handleStartSharing}>Start Screen Share</button>
        ) : (
          <button onClick={stopScreenShare}>Stop Sharing</button>
        )}

        {/* Live Preview (hidden with display: 'none') */}
        <div style={{ marginTop: "20px" }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: "400px",
              border: "1px solid #ccc",
              display: isSharing ? "block" : "none",
            }}
          />
        </div>

        {boardImage && (
          <div>
            <h3>USER SHOWN BOARD</h3>
          </div>
        )}

        {/* canvas for drawing and exporting frames*/}
        <canvas id="videoCanvas" ref={canvasRef} style={{ display: "none" }} />

        {/* canvas for showing the user their move's accuracy */}
        <canvas id="evaluationCanvas" ref={evaluationCanvasRef} />
      </div>
    </>
  );
}

export default ShareScreenButton;
