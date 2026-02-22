import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Info,
  RefreshCw,
  Recycle,
  Trash2,
  Leaf,
  Timer,
  Zap,
  Volume2,
  VolumeX,
} from "lucide-react";

/**
 * The Sort-It Challenge (QR-ready MVP)
 * ✅ Anonymous (no names/emails)
 * ✅ Forces exactly 5 items
 * ✅ Feedback after each item (right/wrong + why + misconception)
 * ✅ Gamey additions (your Point 1):
 *    ⏱ 10s timer per item (B: timeout marks wrong; user still presses Next)
 *    🔥 streak tracker
 *    🎉 lightweight confetti burst on correct
 *    🔊 sound effects toggle (ON by default) — implemented via WebAudio (no files)
 * ✅ Educational component + Donation link
 */

const GAME_SIZE = 5;
const TIME_PER_ITEM = 10; // seconds

const LINKS = {
  learnMore: "https://www.equiterre.org/en/",
};

const BINS = {
  compost: {
    key: "compost",
    label: "Compost",
    icon: Leaf,
    short: "Food + soiled paper",
  },
  recycling: {
    key: "recycling",
    label: "Recycling",
    icon: Recycle,
    short: "Clean containers + metals",
  },
  garbage: {
    key: "garbage",
    label: "Garbage",
    icon: Trash2,
    short: "Mixed/contaminated",
  },
};

/**
 * “General best practice” item bank.
 * NOTE: Sorting rules vary by municipality/campus — this is intentionally generic.
 */
const ITEMS = [
  {
    id: "coffee-cup",
    name: "Disposable coffee cup (plastic-lined)",
    note: "Assume no special cup-recycling stream.",
    correctBin: "garbage",
    why:
      "Many paper cups are lined with plastic, so they’re not accepted in standard paper recycling. Unless your campus has a dedicated cup stream, treat it as garbage.",
    misconception:
      "‘It’s paper so it must be recyclable.’ The lining makes it different from plain paper.",
  },
  {
    id: "coffee-lid",
    name: "Coffee cup plastic lid",
    note: "Empty/clean.",
    correctBin: "garbage",
    why:
      "Small, lightweight lids often aren’t captured well by sorting equipment and are frequently not accepted in curbside programs.",
    misconception:
      "‘All hard plastic is recyclable.’ Acceptance depends on size/shape and local rules.",
  },
  {
    id: "pizza-box-greasy",
    name: "Greasy pizza box bottom",
    note: "Oil/cheese stains.",
    correctBin: "compost",
    why:
      "Soiled paper/cardboard is usually not recyclable. Many compost systems accept greasy cardboard because it breaks down.",
    misconception:
      "‘Cardboard always goes in recycling.’ Not when it’s food-soiled.",
  },
  {
    id: "pizza-box-top-clean",
    name: "Clean pizza box top",
    note: "No grease.",
    correctBin: "recycling",
    why:
      "Clean, dry cardboard is typically recyclable. Tear off the greasy part and recycle the clean portion.",
    misconception:
      "‘If part is dirty, the whole thing is garbage.’ You can split it.",
  },
  {
    id: "napkin-used",
    name: "Used paper napkin",
    note: "Food residue.",
    correctBin: "compost",
    why:
      "Soiled paper is usually compostable (and typically not recyclable).",
    misconception:
      "‘Paper always goes to recycling.’ Paper with food residue doesn’t.",
  },
  {
    id: "paper-towel-used",
    name: "Used paper towel",
    note: "From washing hands / wiping spills.",
    correctBin: "compost",
    why:
      "Paper towels are designed to be absorbent and are generally not recyclable; compost is the best option when available.",
    misconception:
      "‘It’s paper so recycling.’ The fibers are too short and often contaminated.",
  },
  {
    id: "aluminum-can",
    name: "Aluminum can",
    note: "Empty.",
    correctBin: "recycling",
    why:
      "Aluminum is highly recyclable and valuable in recycling streams. Empty it first.",
    misconception:
      "‘Rinse perfectly or don’t recycle.’ Empty is usually sufficient; avoid heavy food residue.",
  },
  {
    id: "plastic-cutlery",
    name: "Plastic fork/knife",
    note: "Typical takeout cutlery.",
    correctBin: "garbage",
    why:
      "Plastic cutlery is usually not accepted because it’s small and often made of mixed plastics that are hard to recycle.",
    misconception:
      "‘It has a recycling symbol so it’s recyclable.’ Symbols don’t guarantee acceptance.",
  },
  {
    id: "styrofoam",
    name: "Foam (Styrofoam) takeout container",
    note: "Clean-ish.",
    correctBin: "garbage",
    why:
      "Foam is lightweight, breaks into pieces, and is rarely accepted in standard recycling programs.",
    misconception:
      "‘It’s plastic so it’s recyclable.’ Foam is a special case and typically not accepted.",
  },
  {
    id: "clamshell-black",
    name: "Black plastic takeout container",
    note: "Rinsed.",
    correctBin: "garbage",
    why:
      "Many optical sorting systems can’t detect black plastic well, so it often ends up as residue (garbage).",
    misconception:
      "‘If it’s a container, it’s recyclable.’ Color/material can make it non-sortable.",
  },
  {
    id: "compostable-cup",
    name: "“Compostable” bioplastic cup (PLA)",
    note: "Only compostable in certain industrial systems.",
    correctBin: "garbage",
    why:
      "Bioplastics are only compostable in specific industrial compost facilities. Without a verified stream, treat it as garbage to avoid contaminating recycling/compost.",
    misconception:
      "‘Compostable’ means backyard compost. Often it doesn’t.",
  },
  {
    id: "chip-bag",
    name: "Chip bag (metallic lining)",
    note: "Empty.",
    correctBin: "garbage",
    why:
      "Multi-layer packaging (plastic + metal layers) is difficult to recycle in standard systems.",
    misconception:
      "‘It’s plastic so recycling.’ Mixed materials usually aren’t accepted.",
  },
  {
    id: "receipt",
    name: "Thermal paper receipt",
    note: "From a cafe.",
    correctBin: "garbage",
    why:
      "Thermal paper is treated differently from regular paper and is often not accepted in recycling.",
    misconception:
      "‘All paper is recyclable.’ Receipts are a common exception.",
  },
  {
    id: "bottle-cap",
    name: "Plastic bottle cap",
    note: "Best practice often: keep on bottle (rules vary).",
    correctBin: "recycling",
    why:
      "In many systems, keeping the cap on the empty bottle helps prevent small pieces from falling through sorting equipment. Local rules can differ.",
    misconception:
      "‘Caps always go in garbage.’ Often better on the bottle—check local guidance.",
  },
  {
    id: "red-solo-cup",
    name: "Red Solo cup",
    note: "Rinsed.",
    correctBin: "garbage",
    why:
      "Many programs don’t accept certain rigid plastics like #6 (polystyrene) cups, and small cups may not be sorted reliably.",
    misconception:
      "‘Hard plastic = recycling.’ Not always, especially with certain resins.",
  },
  {
    id: "foil-soiled",
    name: "Aluminum foil (food-soiled)",
    note: "Greasy.",
    correctBin: "garbage",
    why:
      "Clean foil can be recyclable, but food-soiled foil contaminates recycling and is often rejected.",
    misconception:
      "‘Metal always recycles.’ Clean matters.",
  },
];

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickRandomItems(bank, n) {
  return shuffle(bank).slice(0, n);
}

function BinButton({ binKey, label, Icon, onClick, disabled }) {
  return (
    <Button
      onClick={() => onClick(binKey)}
      disabled={disabled}
      className="w-full h-14 rounded-2xl flex items-center justify-center gap-2"
      variant="secondary"
    >
      <Icon className="w-5 h-5" />
      <span className="font-semibold">{label}</span>
    </Button>
  );
}

function PillarCallout() {
  return (
    <div className="rounded-2xl border p-4 bg-background/50">
      <div className="flex items-center gap-2 mb-2">
        <Info className="w-5 h-5" />
        <div className="font-semibold">Why this matters (Production & Consumption)</div>
      </div>
      <p className="text-sm leading-relaxed">
        Sorting is one small action in a bigger system. The choices we make—what we buy, what we throw away,
        and how we sort—shape demand for single-use products and determine what ends up reused, recycled,
        composted, or landfilled. Getting it right reduces contamination, improves recovery, and supports more
        responsible production and consumption.
      </p>
    </div>
  );
}

function useAudio() {
  const ctxRef = useRef(null);

  function ensureCtx() {
    if (!ctxRef.current) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctxRef.current = new AudioContext();
    }
    return ctxRef.current;
  }

  function beep({ type = "sine", freq = 440, duration = 0.08, gain = 0.06 } = {}) {
    const ctx = ensureCtx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(ctx.destination);
    const now = ctx.currentTime;
    osc.start(now);
    osc.stop(now + duration);
  }

  function correct() {
    beep({ type: "sine", freq: 659, duration: 0.07, gain: 0.06 });
    setTimeout(() => beep({ type: "sine", freq: 784, duration: 0.07, gain: 0.06 }), 70);
  }

  function wrong() {
    beep({ type: "triangle", freq: 220, duration: 0.12, gain: 0.06 });
  }

  function timeout() {
    beep({ type: "square", freq: 330, duration: 0.05, gain: 0.05 });
    setTimeout(() => beep({ type: "square", freq: 330, duration: 0.05, gain: 0.05 }), 90);
  }

  return { correct, wrong, timeout };
}

function ConfettiLayer({ bursts }) {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50">
      {bursts.map((b) => (
        <div
          key={b.id}
          className="confetti-burst"
          style={{ left: `${b.x}%`, top: `${b.y}%` }}
        >
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} className="confetti-piece" style={{ "--i": i }} />
          ))}
        </div>
      ))}

      <style>{`
        .confetti-burst{position:absolute; width:1px; height:1px;}
        .confetti-piece{
          position:absolute;
          width:8px;
          height:4px;
          border-radius:999px;
          background: currentColor;
          opacity: 0.95;
          transform: translate(0,0);
          animation: confetti 700ms ease-out forwards;
          color: hsl(var(--foreground));
        }
        .confetti-piece:nth-child(3n){ color: hsl(var(--primary)); }
        .confetti-piece:nth-child(3n+1){ color: hsl(var(--ring)); }
        .confetti-piece:nth-child(3n+2){ color: hsl(var(--muted-foreground)); }
        .confetti-piece{
          --angle: calc((var(--i) * 20deg));
          --dist: calc(40px + (var(--i) % 6) * 10px);
        }
        @keyframes confetti {
          0% { transform: rotate(var(--angle)) translateX(0) translateY(0); }
          100% { transform: rotate(var(--angle)) translateX(var(--dist)) translateY(80px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

export default function SortItChallengeApp() {
  const [screen, setScreen] = useState("start"); // start | play | done
  const [roundItems, setRoundItems] = useState(() => pickRandomItems(ITEMS, GAME_SIZE));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]); // {item, chosenBin, isCorrect, timedOut}
  const [showFeedback, setShowFeedback] = useState(false);

  // Gamey stats
  const [timeLeft, setTimeLeft] = useState(TIME_PER_ITEM);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [soundOn, setSoundOn] = useState(true); // default ON

  // Confetti
  const [bursts, setBursts] = useState([]); // {id,x,y}

  const audio = useAudio();
  const current = roundItems[index];

  const score = useMemo(() => answers.filter((a) => a?.isCorrect).length, [answers]);

  const progress = useMemo(() => {
    if (screen !== "play") return 0;
    return Math.round((index / GAME_SIZE) * 100);
  }, [screen, index]);

  // Timer tick
  useEffect(() => {
    if (screen !== "play") return;
    if (!current) return;
    if (showFeedback) return; // pause during feedback

    setTimeLeft(TIME_PER_ITEM);

    const interval = window.setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, index, showFeedback]);

  // Timeout handling (B)
  useEffect(() => {
    if (screen !== "play") return;
    if (showFeedback) return;
    if (timeLeft > 0) return;
    if (!current) return;

    // Mark wrong due to timeout and show feedback
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = {
        item: current,
        chosenBin: "timeout",
        isCorrect: false,
        timedOut: true,
      };
      return next;
    });
    setStreak(0);
    if (soundOn) audio.timeout();
    setShowFeedback(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, screen, showFeedback, index, current, soundOn]);

  function burstConfetti() {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const x = 50; // center-ish for mobile
    const y = 20;
    const b = { id, x, y };
    setBursts((prev) => [...prev, b]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((p) => p.id !== id));
    }, 800);
  }

  function resetAll() {
    setRoundItems(pickRandomItems(ITEMS, GAME_SIZE));
    setIndex(0);
    setAnswers([]);
    setShowFeedback(false);
    setTimeLeft(TIME_PER_ITEM);
    setStreak(0);
    setBestStreak(0);
    setScreen("start");
  }

  function startGame() {
    setRoundItems(pickRandomItems(ITEMS, GAME_SIZE));
    setIndex(0);
    setAnswers([]);
    setShowFeedback(false);
    setTimeLeft(TIME_PER_ITEM);
    setStreak(0);
    setBestStreak(0);
    setScreen("play");
  }

  function chooseBin(binKey) {
    if (!current) return;
    if (showFeedback) return;

    const isCorrect = binKey === current.correctBin;
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = { item: current, chosenBin: binKey, isCorrect, timedOut: false };
      return next;
    });

    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      if (soundOn) audio.correct();
      burstConfetti();
    } else {
      setStreak(0);
      if (soundOn) audio.wrong();
    }

    setShowFeedback(true);
  }

  function nextItem() {
    setShowFeedback(false);
    setTimeLeft(TIME_PER_ITEM);

    if (index + 1 >= GAME_SIZE) {
      setScreen("done");
      return;
    }
    setIndex((i) => i + 1);
  }

  const feedbackRecord = answers[index];

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-background to-muted/30">
      <ConfettiLayer bursts={bursts} />

      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-6">
          <div>
            <div className="text-2xl sm:text-3xl font-bold">The Sort-It Challenge</div>
            <div className="text-sm text-muted-foreground">
              Sort 5 common campus items into Compost, Recycling, or Garbage.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-2xl"
              onClick={() => setSoundOn((s) => !s)}
              title={soundOn ? "Sound on" : "Sound off"}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </Button>
            <Button
              variant="outline"
              className="rounded-2xl"
              onClick={resetAll}
              title="Reset"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {screen === "start" && (
          <div className="grid gap-4">
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className="text-xl">How it works</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-2 text-sm">
                  <div className="flex items-start gap-2">
                    <Badge className="rounded-xl">1</Badge>
                    <span>Pick the correct bin for each item (5 total).</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Badge className="rounded-xl">2</Badge>
                    <span>
                      You’ll get instant feedback (why + a common misconception) after each choice.
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Badge className="rounded-xl">3</Badge>
                    <span>
                      At the end, review what you got right/wrong — then learn more or donate.
                    </span>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl border p-3">
                    <div className="font-semibold flex items-center gap-2">
                      <Leaf className="w-4 h-4" /> Compost
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{BINS.compost.short}</div>
                  </div>
                  <div className="rounded-2xl border p-3">
                    <div className="font-semibold flex items-center gap-2">
                      <Recycle className="w-4 h-4" /> Recycling
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{BINS.recycling.short}</div>
                  </div>
                  <div className="rounded-2xl border p-3">
                    <div className="font-semibold flex items-center gap-2">
                      <Trash2 className="w-4 h-4" /> Garbage
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{BINS.garbage.short}</div>
                  </div>
                </div>

                <PillarCallout />

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button className="rounded-2xl h-12" onClick={startGame}>
                    Start the 5-item challenge
                  </Button>
                  
                </div>

                <div className="text-xs text-muted-foreground">
                  Tip: Real rules vary by campus. Volunteers can clarify local exceptions on the spot.
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {screen === "play" && current && (
          <div className="grid gap-4">
            {/* Status bar */}
            <div className="rounded-2xl border p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="text-sm font-semibold">
                  Item {index + 1} of {GAME_SIZE}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-sm text-muted-foreground">
                    Score: {score}/{answers.filter(Boolean).length}
                  </div>
                  <div className="flex items-center gap-1 text-sm">
                    <Zap className="w-4 h-4" />
                    <span className="font-semibold">{streak}</span>
                    <span className="text-muted-foreground">(best {bestStreak})</span>
                  </div>
                </div>
              </div>
              <div className="mt-3">
                <Progress value={progress} />
              </div>
            </div>

            {/* Timer */}
            <div className="rounded-2xl border p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4" />
                <div className="text-sm font-semibold">Time left</div>
              </div>
              <div className="text-sm">
                <span className={`font-bold ${timeLeft <= 3 ? "text-destructive" : ""}`}>
                  {Math.max(0, timeLeft)}s
                </span>
                <span className="text-muted-foreground"> · timeout = incorrect</span>
              </div>
            </div>

            {/* Question */}
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className="text-xl">Where does this go?</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="rounded-2xl border p-4">
                  <div className="text-lg font-bold">{current.name}</div>
                  <div className="text-sm text-muted-foreground mt-1">{current.note}</div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {Object.values(BINS).map((b) => (
                    <BinButton
                      key={b.key}
                      binKey={b.key}
                      label={b.label}
                      Icon={b.icon}
                      onClick={chooseBin}
                      disabled={showFeedback}
                    />
                  ))}
                </div>

                {showFeedback && feedbackRecord && (
                  <div className="rounded-2xl border p-4 grid gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-semibold">
                        {feedbackRecord.timedOut
                          ? "⏰ Time’s up"
                          : feedbackRecord.isCorrect
                            ? "✅ Correct"
                            : "❌ Not quite"}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Correct bin: <span className="font-semibold">{BINS[current.correctBin].label}</span>
                      </div>
                    </div>

                    <div className="text-sm leading-relaxed">{current.why}</div>

                    <div className="rounded-2xl bg-muted/40 p-3">
                      <div className="text-xs font-semibold mb-1">Common misconception</div>
                      <div className="text-sm">{current.misconception}</div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button className="rounded-2xl h-11" onClick={nextItem}>
                        {index + 1 >= GAME_SIZE ? "Finish" : "Next item"}
                      </Button>
                      <Button
                        className="rounded-2xl h-11"
                        variant="secondary"
                        onClick={() => window.open(LINKS.learnMore, "_blank")}
                      >
                        Learn more
                      </Button>
                      <Button
                        className="rounded-2xl h-11"
                        variant="secondary"
                        
                      >
                        Donate
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <PillarCallout />
          </div>
        )}

        {screen === "done" && (
          <div className="grid gap-4">
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle className="text-xl">Your results</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="rounded-2xl border p-4">
                  <div className="text-3xl font-bold">
                    {score} / {GAME_SIZE}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Review what you got right and wrong below.
                  </div>
                </div>

                <div className="grid gap-3">
                  {answers.map((a, i) => (
                    <div key={a.item.id} className="rounded-2xl border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold">
                            {i + 1}. {a.item.name}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">{a.item.note}</div>
                        </div>
                        <div className="text-sm font-semibold">
                          {a.timedOut ? "⏰" : a.isCorrect ? "✅" : "❌"}
                        </div>
                      </div>

                      <div className="mt-3 text-sm">
                        <span className="text-muted-foreground">You chose:</span>{" "}
                        <span className="font-semibold">
                          {a.timedOut ? "Timed out" : BINS[a.chosenBin]?.label}
                        </span>
                        <span className="text-muted-foreground"> · Correct:</span>{" "}
                        <span className="font-semibold">{BINS[a.item.correctBin].label}</span>
                      </div>

                      {!a.isCorrect && (
                        <div className="mt-2 text-sm leading-relaxed">
                          <span className="font-semibold">Why:</span> {a.item.why}
                        </div>
                      )}

                      <div className="mt-2 text-sm leading-relaxed">
                        <span className="font-semibold">Misconception:</span> {a.item.misconception}
                      </div>
                    </div>
                  ))}
                </div>

                <PillarCallout />

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button className="rounded-2xl h-12" onClick={startGame}>
                    Play again (new 5 items)
                  </Button>
                  
                </div>

                <div className="text-xs text-muted-foreground">
                  Anonymous by design (no tracking). Want campus-specific rules? We can swap the item bank.
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="mt-10 text-xs text-muted-foreground">
          Built for quick QR-code events. Sound defaults ON (toggle in top-right).
        </div>
      </div>
    </div>
  );
}
