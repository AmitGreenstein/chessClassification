import "./App.css";
import ShareScreenButton from "./components/shareScreenButton";
import PipVideoBoard from "./components/pipVideoBoard";
import { useState, useRef, useEffect } from "react";

function App() {
  const [boardImage, setBoardImage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  return (
    <>
      <div>
        <ShareScreenButton videoRef={videoRef} streamRef={streamRef} canvasRef={canvasRef} boardImage={boardImage} setBoardImage={setBoardImage} />
        <PipVideoBoard videoRef={videoRef} boardImage={boardImage} />
      </div>
    </>
  );
}

export default App;
