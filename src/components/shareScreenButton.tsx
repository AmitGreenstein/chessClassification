import { useState, useEffect } from "react";

interface Props {
  videoRef: { current: HTMLVideoElement | null };
  streamRef: { current: MediaStream | null };
  canvasRef: { current: HTMLCanvasElement | null };
  setBoardImage: React.Dispatch<React.SetStateAction<string | null>>;
  setCanEvaluate: React.Dispatch<React.SetStateAction<boolean>>;
}

function ShareScreenButton({
  videoRef,
  streamRef,
  canvasRef,
  setBoardImage,
  setCanEvaluate,
}: Props) {
  const [isSharing, setIsSharing] = useState(false);
  const SCREENSHOT_INTERVAL = 2000; // 2 seconds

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
        await videoRef.current.play()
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
        if (data.recent_move_position !== null && data.recent_move_position !== undefined) {
          setCanEvaluate(true);
        }
      },
      "image/jpeg",
      0.8,
    );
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

        {/* Live Preview */}
        <div style={{ marginTop: "20px" }}>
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
        </div>

        {/* canvas for drawing and exporting frames*/}
        <canvas id="videoCanvas" ref={canvasRef} style={{ display: "none" }} />
      </div>
    </>
  );
}

export default ShareScreenButton;
