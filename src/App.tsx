import { useEffect, useRef, useState, useCallback } from "react";
import { supabase, type ScoreEntry } from "./supabaseClient";
import AuthModal from "./components/AuthModal";
import Sidebar from "./components/Sidebar";

const GRID_SIZE = 20;
const MIN_BOARD_SIZE = 240;
const MAX_BOARD_SIZE = 640;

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
  const gameAreaRef = useRef<HTMLDivElement>(null);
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
  const [boardSize, setBoardSize] = useState(400);
  const [leaderboard, setLeaderboard] = useState<ScoreEntry[]>([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [user, setUser] = useState<{ id: string; username: string } | null>(null);

  // Verifica se já existe uma sessão ativa, e escuta mudanças de login/logout
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user;
      if (sessionUser) {
        setUser({
          id: sessionUser.id,
          username: (sessionUser.user_metadata?.username as string) ?? "Jogador",
        });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          username: (session.user.user_metadata?.username as string) ?? "Jogador",
        });
      } else {
        setUser(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // Sidebar aberta por padrão no computador, fechada por padrão no celular
  useEffect(() => {
    const isTouch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    setIsSidebarOpen(!isTouch);
  }, []);

  const fetchLeaderboard = useCallback(async () => {
    // Busca um lote maior, já ordenado do maior pro menor placar
    const { data, error } = await supabase
      .from("scores")
      .select("*")
      .order("score", { ascending: false })
      .limit(200);

    if (!error && data) {
      // Como a ordem já é do maior pro menor, a primeira ocorrência
      // de cada usuário é automaticamente a sua melhor pontuação
      const seenUsers = new Set<string>();
      const bestScores: ScoreEntry[] = [];

      for (const entry of data as ScoreEntry[]) {
        if (!seenUsers.has(entry.user_id)) {
          seenUsers.add(entry.user_id);
          bestScores.push(entry);
        }
        if (bestScores.length >= 10) break;
      }

      setLeaderboard(bestScores);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const submitScore = useCallback(async () => {
    if (!user) return;
    setIsSubmitting(true);
    const { error } = await supabase
      .from("scores")
      .insert({ player_name: user.username, score, user_id: user.id });
    setIsSubmitting(false);
    if (!error) {
      setHasSubmitted(true);
      fetchLeaderboard();
    }
  }, [user, score, fetchLeaderboard]);

  // Salva a pontuação automaticamente assim que o jogo termina, se o usuário estiver logado
  useEffect(() => {
    if (isGameOver && user && !hasSubmitted && !isSubmitting) {
      submitScore();
    }
  }, [isGameOver, user, hasSubmitted, isSubmitting, submitScore]);

  // Fundo 100% preto, sem margens/bordas brancas do navegador
  useEffect(() => {
    document.documentElement.style.margin = "0";
    document.documentElement.style.padding = "0";
    document.documentElement.style.backgroundColor = "#000000";
    document.documentElement.style.overflowX = "hidden";
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.backgroundColor = "#000000";
    document.body.style.overflowX = "hidden";
    document.body.style.overflowY = "auto";
  }, []);

  // Mede o espaço realmente disponível e calcula o maior quadrado que cabe nele
  useEffect(() => {
    const area = gameAreaRef.current;
    if (!area) return;

    const updateSize = () => {
      const { width, height } = area.getBoundingClientRect();
      const available = Math.floor(Math.min(width, height)) - 8;
      const clamped = Math.max(
        MIN_BOARD_SIZE,
        Math.min(MAX_BOARD_SIZE, available)
      );
      setBoardSize(clamped);
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(area);
    window.addEventListener("resize", updateSize);
    window.addEventListener("orientationchange", updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
      window.removeEventListener("orientationchange", updateSize);
    };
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
    setHasSubmitted(false);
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

  // Loop principal do jogo — desenha usando o boardSize atual em pixels reais do canvas
  useEffect(() => {
    if (!isRunning) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;
    let animationId: number;
    let lastTime = 0;

    const draw = () => {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = "rgba(0, 255, 100, 0.05)";
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(canvas.width, i * cellSize);
        ctx.stroke();
      }

      ctx.fillStyle = "#ff0044";
      ctx.fillRect(
        foodRef.current.x * cellSize + 2,
        foodRef.current.y * cellSize + 2,
        cellSize - 4,
        cellSize - 4
      );

      snakeRef.current.forEach((segment, index) => {
        ctx.fillStyle = index === 0 ? "#7fff9f" : "#39ff14";
        ctx.fillRect(
          segment.x * cellSize + 1,
          segment.y * cellSize + 1,
          cellSize - 2,
          cellSize - 2
        );
      });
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

      // Colisão com a parede: bater na borda encerra o jogo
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
        // A cada comida, a cobra fica um pouquinho mais rápida (com um limite mínimo)
        speedRef.current = Math.max(45, speedRef.current - 1.5);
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
  }, [isRunning, boardSize]);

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
        width: "100%",
        height: "100dvh",
        backgroundColor: "#000000",
        fontFamily: "'Courier New', monospace",
        color: "#39ff14",
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      {/* Cabeçalho: título, placar e velocidade (altura fixa) */}
      <div style={{ flexShrink: 0, width: "100%", textAlign: "center", paddingTop: "clamp(8px, 2vh, 20px)" }}>
        <h1
          style={{
            letterSpacing: "4px",
            margin: "0 0 8px 0",
            fontSize: "clamp(20px, 4.5vw, 38px)",
            padding: "0 8px",
          }}
        >
          JOGO DA COBRINHA
        </h1>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "40px",
            marginBottom: "8px",
            fontSize: "clamp(13px, 2.2vw, 18px)",
          }}
        >
          <span>SCORE: {score}</span>
          <span>RECORDE: {highScore}</span>
        </div>

        <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginBottom: "6px" }}>
          {(["LENTO", "MEDIO", "RAPIDO"] as SpeedLevel[]).map((level) => (
            <button
              key={level}
              onClick={() => {
                setSpeedLevel(level);
                speedRef.current = SPEED_MAP[level];
              }}
              style={{
                padding: "5px 12px",
                fontSize: "clamp(11px, 1.8vw, 13px)",
                fontFamily: "'Courier New', monospace",
                backgroundColor: speedLevel === level ? "#39ff14" : "transparent",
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
      </div>

      {/* Área do jogo: ocupa todo o espaço restante, tabuleiro centralizado e sempre quadrado */}
      <div
        ref={gameAreaRef}
        style={{
          flex: "1 1 auto",
          minHeight: 0,
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ position: "relative", width: boardSize, height: boardSize, marginBottom: "16px" }}>
          <canvas
            ref={canvasRef}
            width={boardSize}
            height={boardSize}
            style={{
              border: "2px solid #39ff14",
              boxShadow: "0 0 20px rgba(57, 255, 20, 0.5)",
              width: "100%",
              height: "100%",
              display: "block",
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
                <>
                  <p style={{ fontSize: "22px", color: "#ff0044" }}>GAME OVER</p>
                  <p style={{ fontSize: "14px", opacity: 0.8 }}>
                    Pontuação: {score}
                  </p>

                  {!hasSubmitted ? (
                    user ? (
                      <p style={{ fontSize: "13px", opacity: 0.8 }}>
                        {isSubmitting ? "Salvando pontuação..." : "Salvando..."}
                      </p>
                    ) : (
                      <div style={{ textAlign: "center" }}>
                        <p style={{ fontSize: "12px", opacity: 0.8, marginBottom: "8px" }}>
                          Faça login para salvar sua pontuação no ranking
                        </p>
                        <button
                          onClick={() => setIsAuthModalOpen(true)}
                          style={{
                            padding: "8px 18px",
                            backgroundColor: "transparent",
                            border: "1px solid #39ff14",
                            color: "#39ff14",
                            fontFamily: "'Courier New', monospace",
                            fontSize: "14px",
                            cursor: "pointer",
                            borderRadius: "6px",
                          }}
                        >
                          ENTRAR / CADASTRAR
                        </button>
                      </div>
                    )
                  ) : (
                    <p style={{ fontSize: "13px", color: "#39ff14" }}>
                      Pontuação salva no ranking!
                    </p>
                  )}
                </>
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
      </div>

      {/* D-pad: só aparece em telas touch (controlado via CSS .dpad-controls) */}
      <div
        className="dpad-controls"
        style={{
          flexShrink: 0,
          marginBottom: "12px",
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

      {/* Ícone fixo: só aparece quando o ranking está fechado, pra não sobrepor o painel */}
      {!isSidebarOpen && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          style={{
            position: "fixed",
            top: "16px",
            left: "16px",
            zIndex: 60,
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            backgroundColor: "#000000",
            border: "2px solid #39ff14",
            color: "#39ff14",
            fontSize: "20px",
            cursor: "pointer",
          }}
          aria-label="Abrir ranking"
        >
          🏆
        </button>
      )}

      {/* Ícone fixo: abre o modal de perfil / login */}
      <button
        onClick={() => setIsAuthModalOpen(true)}
        style={{
          position: "fixed",
          top: "16px",
          right: "16px",
          zIndex: 60,
          width: "44px",
          height: "44px",
          borderRadius: "50%",
          backgroundColor: user ? "#39ff14" : "#000000",
          border: "2px solid #39ff14",
          color: user ? "#000000" : "#39ff14",
          fontSize: user ? "18px" : "20px",
          fontWeight: "bold",
          cursor: "pointer",
        }}
        aria-label="Abrir perfil"
      >
        {user ? user.username.charAt(0).toUpperCase() : "👤"}
      </button>

      <Sidebar
        leaderboard={leaderboard}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUsername={user?.username ?? null}
        onAuthSuccess={(username) => {
          fetchLeaderboard();
          void username;
        }}
        onLogout={() => setUser(null)}
      />
    </div>
  );
}