import { useEffect, useRef, useState, useCallback } from "react";

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;

type Point = { x: number; y: number };
type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type SpeedLevel = "LENTO" | "MEDIO" | "RAPIDO";

const SPEED_MAP: Record<SpeedLevel, number> = {
  LENTO: 200,
  MEDIO: 130,
  RAPIDO: 80,
};

function getRandomFoodPosition(snake: Point[]): Point {
  let newFood: Point;
  do {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  } while (snake.some((seg) => seg.x === newFood.x && seg.y === newFood.y));
  return newFood;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snakeRef = useRef<Point[]>([{ x: 10, y: 10 }]);
  const directionRef = useRef<Direction>("RIGHT");
  const nextDirectionRef = useRef<Direction>("RIGHT");
  const foodRef = useRef<Point>(getRandomFoodPosition(snakeRef.current));
  const speedRef = useRef<number>(SPEED_MAP.MEDIO);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [speedLevel, setSpeedLevel] = useState<SpeedLevel>("MEDIO");

  // Fundo 100% preto em toda a página, sem margens/bordas brancas
  useEffect(() => {
    document.documentElement.style.margin = "0";
    document.documentElement.style.padding = "0";
    document.documentElement.style.backgroundColor = "#000000";
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.backgroundColor = "#000000";
    document.body.style.overflowX = "hidden";
    document.body.style.overflowY = "auto";
  }, []);

  const changeDirection = useCallback((newDir: Direction) => {
    const current = directionRef.current;
    if (newDir === "UP" && current !== "DOWN") nextDirectionRef.current = "UP";
    else if (newDir === "DOWN" && current !== "UP") nextDirectionRef.current = "DOWN";
    else if (newDir === "LEFT" && current !== "RIGHT") nextDirectionRef.current = "LEFT";
    else if (newDir === "RIGHT" && current !== "LEFT") nextDirectionRef.current = "RIGHT";
  }, []);

  const resetGame = useCallback(() => {
    snakeRef.current = [{ x: 10, y: 10 }];
    directionRef.current = "RIGHT";
    nextDirectionRef.current = "RIGHT";
    foodRef.current = getRandomFoodPosition(snakeRef.current);
    speedRef.current = SPEED_MAP[speedLevel];
    setScore(0);
    setIsGameOver(false);
    setIsRunning(true);
  }, [speedLevel]);

  // Controles de teclado
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      if (key === "ArrowUp" || key === "w") changeDirection("UP");
      else if (key === "ArrowDown" || key === "s") changeDirection("DOWN");
      else if (key === "ArrowLeft" || key === "a") changeDirection("LEFT");
      else if (key === "ArrowRight" || key === "d") changeDirection("RIGHT");
      else if (key === " ") {
        if (isGameOver || !isRunning) resetGame();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isGameOver, isRunning, resetGame, changeDirection]);

  // Loop principal do jogo
  useEffect(() => {
    if (!isRunning) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let lastTime = 0;

    const draw = () => {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      ctx.strokeStyle = "rgba(0, 255, 100, 0.05)";
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
      }

      ctx.shadowBlur = 15;
      ctx.shadowColor = "#ff0044";
      ctx.fillStyle = "#ff0044";
      ctx.fillRect(
        foodRef.current.x * CELL_SIZE + 2,
        foodRef.current.y * CELL_SIZE + 2,
        CELL_SIZE - 4,
        CELL_SIZE - 4
      );

      snakeRef.current.forEach((segment, index) => {
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#39ff14";
        ctx.fillStyle = index === 0 ? "#7fff9f" : "#39ff14";
        ctx.fillRect(
          segment.x * CELL_SIZE + 1,
          segment.y * CELL_SIZE + 1,
          CELL_SIZE - 2,
          CELL_SIZE - 2
        );
      });

      ctx.shadowBlur = 0;
    };

    const update = () => {
      directionRef.current = nextDirectionRef.current;
      const head = { ...snakeRef.current[0] };

      switch (directionRef.current) {
        case "UP": head.y -= 1; break;
        case "DOWN": head.y += 1; break;
        case "LEFT": head.x -= 1; break;
        case "RIGHT": head.x += 1; break;
      }

      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        setIsRunning(false);
        setIsGameOver(true);
        return;
      }

      if (snakeRef.current.some((seg) => seg.x === head.x && seg.y === head.y)) {
        setIsRunning(false);
        setIsGameOver(true);
        return;
      }

      const newSnake = [head, ...snakeRef.current];

      if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
        setScore((prev) => {
          const newScore = prev + 10;
          setHighScore((prevHigh) => Math.max(prevHigh, newScore));
          return newScore;
        });
        foodRef.current = getRandomFoodPosition(newSnake);
      } else {
        newSnake.pop();
      }

      snakeRef.current = newSnake;
    };

    const loop = (time: number) => {
      if (time - lastTime >= speedRef.current) {
        update();
        draw();
        lastTime = time;
      }
      if (isRunning) {
        animationId = requestAnimationFrame(loop);
      }
    };

    animationId = requestAnimationFrame(loop);
    draw();

    return () => cancelAnimationFrame(animationId);
  }, [isRunning]);

  const dpadButtonStyle: React.CSSProperties = {
    width: "56px",
    height: "56px",
    backgroundColor: "rgba(57, 255, 20, 0.08)",
    border: "2px solid #39ff14",
    color: "#39ff14",
    fontSize: "22px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    userSelect: "none",
    touchAction: "manipulation",
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        width: "100%",
        minHeight: "100vh",
        overflowX: "hidden",
        backgroundColor: "#000000",
        fontFamily: "'Courier New', monospace",
        color: "#39ff14",
        paddingTop: "24px",
        paddingBottom: "24px",
        boxSizing: "border-box",
      }}
    >
      <h1
        style={{
          textShadow: "0 0 10px #39ff14, 0 0 20px #39ff14",
          letterSpacing: "4px",
          marginBottom: "10px",
        }}
      >
        JOGO DA COBRINHA
      </h1>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          width: CANVAS_SIZE,
          marginBottom: "10px",
          fontSize: "18px",
        }}
      >
        <span>SCORE: {score}</span>
        <span>RECORDE: {highScore}</span>
      </div>

      {/* Seletor de velocidade */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
        {(["LENTO", "MEDIO", "RAPIDO"] as SpeedLevel[]).map((level) => (
          <button
            key={level}
            onClick={() => {
              setSpeedLevel(level);
              speedRef.current = SPEED_MAP[level];
            }}
            style={{
              padding: "6px 14px",
              fontSize: "13px",
              fontFamily: "'Courier New', monospace",
              backgroundColor:
                speedLevel === level ? "#39ff14" : "transparent",
              color: speedLevel === level ? "#000000" : "#39ff14",
              border: "1px solid #39ff14",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            {level}
          </button>
        ))}
      </div>

      <div style={{ position: "relative" }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          style={{
            border: "2px solid #39ff14",
            boxShadow: "0 0 20px rgba(57, 255, 20, 0.5)",
            maxWidth: "90vw",
            height: "auto",
          }}
        />

        {!isRunning && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(0,0,0,0.85)",
              gap: "12px",
            }}
          >
            {isGameOver && (
              <p style={{ fontSize: "22px", color: "#ff0044" }}>GAME OVER</p>
            )}
            <button
              onClick={resetGame}
              style={{
                padding: "10px 24px",
                backgroundColor: "transparent",
                border: "2px solid #39ff14",
                color: "#39ff14",
                fontFamily: "'Courier New', monospace",
                fontSize: "16px",
                cursor: "pointer",
                textShadow: "0 0 5px #39ff14",
              }}
            >
              {isGameOver ? "JOGAR NOVAMENTE" : "INICIAR (ou ESPAÇO)"}
            </button>
          </div>
        )}
      </div>

      {/* Controle touch para celular */}
      <div
        style={{
          marginTop: "18px",
          display: "grid",
          gridTemplateColumns: "60px 60px 60px",
          gridTemplateRows: "60px 60px",
          gap: "6px",
          justifyContent: "center",
        }}
      >
        <div />
        <button
          style={dpadButtonStyle}
          onTouchStart={(e) => { e.preventDefault(); changeDirection("UP"); }}
          onClick={() => changeDirection("UP")}
        >
          ▲
        </button>
        <div />

        <button
          style={dpadButtonStyle}
          onTouchStart={(e) => { e.preventDefault(); changeDirection("LEFT"); }}
          onClick={() => changeDirection("LEFT")}
        >
          ◀
        </button>
        <button
          style={dpadButtonStyle}
          onTouchStart={(e) => { e.preventDefault(); changeDirection("DOWN"); }}
          onClick={() => changeDirection("DOWN")}
        >
          ▼
        </button>
        <button
          style={dpadButtonStyle}
          onTouchStart={(e) => { e.preventDefault(); changeDirection("RIGHT"); }}
          onClick={() => changeDirection("RIGHT")}
        >
          ▶
        </button>
      </div>
    </div>
  );
}