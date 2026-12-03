import "./App.css";
import ShareScreenButton from "./components/shareScreenButton";
import PipVideoBoard from "./components/pipVideoBoard";
import { useState, useRef} from "react";

function App() {
  const [boardImage, setBoardImage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canEvaluate, setCanEvaluate] = useState<boolean>(false);

  return (
    <>
      <div>
        <ShareScreenButton videoRef={videoRef} streamRef={streamRef} canvasRef={canvasRef} boardImage={boardImage} setBoardImage={setBoardImage} setCanEvaluate={setCanEvaluate} />
        <PipVideoBoard boardImage={boardImage} canEvaluate={canEvaluate} />
      </div>
    </>
  );
}

export default App;
