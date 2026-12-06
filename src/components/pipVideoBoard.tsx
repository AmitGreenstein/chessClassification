import { useRef, useEffect } from "react";

interface Props {
  boardImage: string | null;
  canEvaluate: boolean;
}
function PipVideoBoard({ boardImage, canEvaluate }: Props) {
  // move evaluation refs
  const evaluationCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);

  const handleVideoPip = async () => {
    if (!pipVideoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await pipVideoRef.current.requestPictureInPicture();
      }
    } catch (error) {
      console.error("Error entering Picture-in-Picture mode:", error);
    }
  };

  // set up the pip video to stream the evaluation canvas
  useEffect(() => {
    const canvas = evaluationCanvasRef.current;
    const video = pipVideoRef.current;
    if (!canvas || !video) return;

    // stream the canvas at 10fps
    const stream = canvas.captureStream(10);
    video.srcObject = stream;
    video.play().catch(() => {});
  }, []);

  useEffect(() => {
    if (!boardImage || !evaluationCanvasRef.current) return;

    const canvas = evaluationCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = async () => {
      if (!canEvaluate) {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        return;
      }

      const response = await fetch("http://localhost:8000/get_evaluation");
      if (!response.ok) return;

      const data = await response.json();
      if (!data.move_classification_picture) return;

      const icon = new Image();
      icon.onload = () => {
        // Paint BOTH board and badge together in the exact same frame (zero flicker!)
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const badgeSize = canvas.width / 16;
        ctx.drawImage(icon, data.x_position, data.y_position, badgeSize, badgeSize);
      };

      icon.src = data.move_classification_picture.startsWith("data:")
        ? data.move_classification_picture
        : `data:image/png;base64,${data.move_classification_picture}`;
    };

    img.src = boardImage;
  }, [boardImage, canEvaluate]);


  return (
    <>
      {canEvaluate && (
        <button onClick={handleVideoPip} style={{ marginTop: "10px" }}>
          start evaluation
        </button>
      )}

      {/* canvas for showing the user their move's accuracy */}
      <canvas
        id="evaluationCanvas"
        ref={evaluationCanvasRef}
        style={{ display: "none" }}
      />
      <video ref={pipVideoRef} muted playsInline style={{ display: "none" }} />
    </>
  );
}

export default PipVideoBoard;
