import { useState, useRef, useEffect } from "react";

function ShareScreenButton() {
  const [isSharing, setIsSharing] = useState(false);
  const [screenshots, setScreenshots] = useState([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const formData = new FormData();
      formData.append('screenshot', blob, `screen-${Date.now()}.jpg`);

      await fetch('/api/upload-screenshot', { method: 'POST', body: formData });
      console.log('Captured screenshot blob:', blob.size, 'bytes');
    }, 'image/jpeg', 0.8);

  return;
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
            display: "none",
          }}
        />
      </div>

      {/* canvas for drawing and exporting frames*/}
      <canvas ref={canvasRef} style={{ display: "none" }} />
    </div>
  </>;
}

export default ShareScreenButton;
