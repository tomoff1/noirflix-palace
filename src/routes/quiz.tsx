import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Gamepad2, Play, RotateCcw, Trophy } from "lucide-react";

export const Route = createFileRoute("/quiz")({
  head: () => ({ meta: [{ title: "Quiz — NoirFlix" }] }),
  component: QuizPage,
});

type Q = { q: string; choices: string[]; a: number; cat: string };
const BANK: Q[] = [
  { q: "Réalisateur d'Inception ?", choices: ["Spielberg", "Nolan", "Tarantino", "Cameron"], a: 1, cat: "Cinéma" },
  { q: "Année de sortie de Pulp Fiction ?", choices: ["1992", "1994", "1996", "1998"], a: 1, cat: "Cinéma" },
  { q: "Combien d'épisodes dans Star Wars (saga skywalker) ?", choices: ["6", "8", "9", "10"], a: 2, cat: "Cinéma" },
  { q: "Acteur principal de Joker (2019) ?", choices: ["Leto", "Phoenix", "Ledger", "Cooper"], a: 1, cat: "Cinéma" },
  { q: "Studio de Toy Story ?", choices: ["DreamWorks", "Pixar", "Disney 2D", "Ghibli"], a: 1, cat: "Animation" },
];

function QuizPage() {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const q = BANK[idx];

  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.a) setScore((s) => s + 1);
    setTimeout(() => {
      if (idx + 1 >= BANK.length) setDone(true);
      else { setIdx((n) => n + 1); setPicked(null); }
    }, 900);
  };

  const reset = () => { setIdx(0); setScore(0); setPicked(null); setDone(false); };

  return (
    <main className="pt-28 pb-20 px-4 md:px-6 max-w-2xl mx-auto">
      <header className="mb-6 animate-fade-up">
        <div className="inline-flex items-center gap-2 tag mb-3"><Gamepad2 className="h-3.5 w-3.5" /> Détente</div>
        <h1 className="text-display text-3xl md:text-4xl font-extrabold">
          <span className="text-gradient-neon">Quiz Cinéma</span>
        </h1>
        <p className="text-white/60 mt-1 text-sm">Choisis une réponse. Animation si GG / raté.</p>
      </header>

      {done ? (
        <div className="glass rounded-3xl p-8 text-center animate-fade-up">
          <Trophy className="h-12 w-12 mx-auto text-yellow-400 mb-3" />
          <h2 className="text-display text-2xl font-bold mb-2">Score : {score}/{BANK.length}</h2>
          <p className="text-white/60 mb-5">{score >= BANK.length - 1 ? "Champion 🎉" : score >= BANK.length / 2 ? "Pas mal !" : "Tu peux mieux faire 😅"}</p>
          <button onClick={reset} className="pill gradient-cyber px-6 py-3 inline-flex items-center gap-2 font-semibold text-white shadow-neon">
            <RotateCcw className="h-4 w-4" /> Rejouer
          </button>
        </div>
      ) : (
        <div className="glass rounded-3xl p-6 md:p-8 animate-fade-up">
          <div className="flex items-center justify-between mb-5 text-xs">
            <span className="tag">Question {idx + 1}/{BANK.length}</span>
            <span className="tag text-cyan-neon">Score : {score}</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold mb-6">{q.q}</h2>
          <div className="space-y-2">
            {q.choices.map((c, i) => {
              const isPicked = picked === i;
              const isCorrect = picked !== null && i === q.a;
              const isWrong = isPicked && i !== q.a;
              return (
                <button
                  key={i}
                  onClick={() => choose(i)}
                  className={`w-full pill text-left px-5 py-3.5 font-medium transition-all ${
                    isCorrect ? "bg-[var(--neon-green)]/20 text-green-neon" :
                    isWrong ? "bg-[var(--neon-pink)]/20 text-pink-neon" :
                    "glass-strong hover:bg-white/10"
                  }`}
                  disabled={picked !== null}
                >
                  <span className="text-white/40 mr-2 font-mono text-sm">{String.fromCharCode(65 + i)}.</span> {c}
                </button>
              );
            })}
          </div>
          <div className="mt-6 text-xs text-white/40 flex items-center gap-2">
            <Play className="h-3.5 w-3.5" /> {q.cat}
          </div>
        </div>
      )}
    </main>
  );
}
