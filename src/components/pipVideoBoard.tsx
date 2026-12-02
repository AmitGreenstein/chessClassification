import { useState, useRef, useEffect } from "react";

interface Props {
    videoRef: { current: HTMLVideoElement | null };
    boardImage: string | null;
}
function PipVideoBoard({ videoRef, boardImage }: Props) {
    // move evaluation refs
     const evaluationCanvasRef = useRef<HTMLCanvasElement | null>(null);
    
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

    
    return (
        <>
            {/* canvas for showing the user their move's accuracy */}
            <canvas id="evaluationCanvas" ref={evaluationCanvasRef} />
        </>
    );
}

export default PipVideoBoard;
