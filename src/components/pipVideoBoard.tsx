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
    },[]);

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
        };

    // Assigning the Base64 string directly works natively
    img.src = boardImage;
    }, [boardImage]);

    useEffect(() => {
        if (canEvaluate){
            handleVideoPip();
        }
    }, [canEvaluate]);

    
    return (
        <>
            {canEvaluate && 
            <button onClick={handleVideoPip} style={{ marginTop: "10px" }}> 
                start evaluation
            </button>}

            {/* canvas for showing the user their move's accuracy */}
            <canvas id="evaluationCanvas" ref={evaluationCanvasRef} />
            <video ref={pipVideoRef} muted playsInline style={{ display: "none" }} />
        </>
    );
}

export default PipVideoBoard;
