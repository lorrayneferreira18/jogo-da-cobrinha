import type { ScoreEntry } from "../supabaseClient";

type SidebarProps = {
  leaderboard: ScoreEntry[];
  isOpen: boolean;
  onClose: () => void;
};

const MEDAL_STYLES = [
  { color: "#FFD700", glow: "rgba(255, 215, 0, 0.6)", emoji: "🥇" }, // ouro
  { color: "#C0C0C0", glow: "rgba(192, 192, 192, 0.6)", emoji: "🥈" }, // prata
  { color: "#CD7F32", glow: "rgba(205, 127, 50, 0.6)", emoji: "🥉" }, // bronze
];

export default function Sidebar({ leaderboard, isOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Fundo escurecido atrás do painel, só aparece quando aberto (útil no celular) */}
      {isOpen && (
        <div
          onClick={onClose}
          className="sidebar-backdrop"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.6)",
            zIndex: 40,
          }}
        />
      )}

      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          height: "100dvh",
          width: "260px",
          maxWidth: "80vw",
          backgroundColor: "#000000",
          borderRight: "2px solid #39ff14",
          zIndex: 50,
          transform: isOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.25s ease",
          fontFamily: "'Courier New', monospace",
          color: "#39ff14",
          display: "flex",
          flexDirection: "column",
          padding: "16px",
          boxSizing: "border-box",
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ fontSize: "18px", margin: 0 }}>
            🏆 RANKING
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "1px solid #39ff14",
              color: "#39ff14",
              width: "28px",
              height: "28px",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            ✕
          </button>
        </div>

        {leaderboard.length === 0 ? (
          <p style={{ opacity: 0.6, fontSize: "13px" }}>Nenhum placar ainda</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {leaderboard.map((entry, index) => {
              const medal = MEDAL_STYLES[index];
              const isTopThree = index < 3;

              return (
                <div
                  key={entry.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: isTopThree ? "10px 12px" : "6px 10px",
                    borderRadius: "8px",
                    border: isTopThree ? `1px solid ${medal.color}` : "1px solid rgba(57,255,20,0.2)",
                    backgroundColor: isTopThree ? "rgba(255,255,255,0.03)" : "transparent",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden" }}>
                    <span style={{ fontSize: isTopThree ? "18px" : "13px", flexShrink: 0 }}>
                      {isTopThree ? medal.emoji : `${index + 1}.`}
                    </span>
                    <span
                      style={{
                        color: isTopThree ? medal.color : "#39ff14",
                        fontSize: isTopThree ? "14px" : "13px",
                        fontWeight: isTopThree ? "bold" : "normal",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {entry.player_name}
                    </span>
                  </div>
                  <span
                    style={{
                      color: isTopThree ? medal.color : "#39ff14",
                      fontSize: isTopThree ? "14px" : "13px",
                      fontWeight: isTopThree ? "bold" : "normal",
                      flexShrink: 0,
                      marginLeft: "8px",
                    }}
                  >
                    {entry.score}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}