"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, RotateCcw, Volume2, Sparkles, Moon, Sun, Monitor, X, VolumeX, Shuffle, Eye, Flame } from "lucide-react";
import { synth } from "../lib/audio-synth";

interface FocusModeWidgetProps {
  onAddFocusMinutes: (minutes: number) => void;
  onAddActivity: (text: string, type: "alarm" | "task" | "pomodoro" | "badge") => void;
  onUnlockBadge: (badgeId: string) => void;
}

const SOUND_PRESETS = [
  "Gentle Chime",
  "Ocean Waves",
  "Rain Sounds",
  "Nature Forest",
  "Soft Piano",
];

export default function FocusModeWidget({
  onAddFocusMinutes,
  onAddActivity,
  onUnlockBadge,
}: FocusModeWidgetProps) {
  // Pomodoro timer values
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [preset, setPreset] = useState<number>(25);

  const [activeSound, setActiveSound] = useState("Ocean Waves");
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);

  // Deep Focus Immersive Overlay
  const [isImmersiveOpen, setIsImmersiveOpen] = useState(false);

  // Time ticker references
  const timerRef = useRef<any>(null);

  const onTimerComplete = useCallback(() => {
    // Play motivational bell chime
    synth.playSound("Motivational Wake Up", volume * 1.5, false);

    const loggedMin = preset;
    onAddFocusMinutes(loggedMin);
    onAddActivity(`Completed direct focus period of ${loggedMin} minutes.`, "pomodoro");
    
    // reset timer
    setMinutes(preset);
    setSeconds(0);

    // badge achievements
    onUnlockBadge("badge-2"); // Focus Catalyst
  }, [volume, preset, onAddFocusMinutes, onAddActivity, onUnlockBadge]);

  // Core Timer Logic
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        if (seconds > 0) {
          setSeconds(seconds - 1);
        } else if (seconds === 0) {
          if (minutes === 0) {
            // Timer completed!
            clearInterval(timerRef.current);
            setIsRunning(false);
            onTimerComplete();
          } else {
            setMinutes(minutes - 1);
            setSeconds(59);
          }
        }
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, minutes, seconds, onTimerComplete]);

  const handleStartStop = () => {
    if (!isRunning) {
      setIsRunning(true);
      // Optional play soundscape on click start
      if (!isMuted) {
        synth.playSound(activeSound, volume, true);
      }
    } else {
      setIsRunning(false);
      synth.stopAll();
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    synth.stopAll();
    setMinutes(preset);
    setSeconds(0);
  };

  const changePreset = (val: number) => {
    setIsRunning(false);
    synth.stopAll();
    setPreset(val);
    setMinutes(val);
    setSeconds(0);
  };

  const handleSoundChange = (val: string) => {
    setActiveSound(val);
    if (isRunning && !isMuted) {
      synth.playSound(val, volume, true);
    }
    // Track Badge
    onUnlockBadge("badge-4"); // Audio Master
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    setIsMuted(v === 0);
    if (isRunning && v > 0) {
      synth.playSound(activeSound, v, true);
    }
  };

  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (nextMute) {
      synth.stopAll();
    } else {
      if (isRunning) {
        synth.playSound(activeSound, volume, true);
      }
    }
  };

  // Convert visual fractions for circular countdown rings
  const totalSeconds = preset * 60;
  const currentSeconds = minutes * 60 + seconds;
  const strokePercent = totalSeconds > 0 ? currentSeconds / totalSeconds : 1;

  return (
    <div id="pomodoro" className="p-5 rounded-2xl border border-slate-200/50 dark:border-indigo-950/60 bg-white/80 dark:bg-[#0c152d]/85 backdrop-blur-xl shadow-xl flex flex-col items-center relative overflow-hidden">
      
      {/* Background radial glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 dark:bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800/50 pb-3">
        <div>
          <h2 className="text-sm font-bold tracking-wider text-slate-400 dark:text-slate-300 uppercase">
            Focus & Sound Deck
          </h2>
          <p className="text-[11px] font-mono text-indigo-600 dark:text-sky-400 font-bold mt-0.5">
            Procedural Audio Mixer
          </p>
        </div>

        {/* Enter Immersive Focus overlay trigger */}
        <button
          id="immersive-focus-toggle"
          onClick={() => setIsImmersiveOpen(true)}
          className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[10px] font-bold shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Zen Portal</span>
        </button>
      </div>

      {/* Preset intervals selector Row */}
      <div className="flex gap-1 mb-5 bg-slate-100/40 dark:bg-slate-900/40 p-1 rounded-xl">
        {([5, 15, 25, 50] as const).map((minsVal) => (
          <button
            key={minsVal}
            onClick={() => changePreset(minsVal)}
            className={`text-[10px] uppercase font-bold px-3 py-1.5 rounded-lg transition-all ${
              preset === minsVal
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                : "text-slate-400 hover:text-slate-600 dark:hover:text-amber-50"
            }`}
          >
            {minsVal}m
          </button>
        ))}
      </div>

      {/* Radial Glass Clock Frame */}
      <div className="relative w-44 h-44 flex items-center justify-center mb-5">
        <svg className="absolute w-full h-full transform -rotate-90">
          <circle
            cx="88"
            cy="88"
            r="78"
            className="stroke-slate-100 dark:stroke-slate-800"
            strokeWidth="5"
            fill="transparent"
          />
          <circle
            cx="88"
            cy="88"
            r="78"
            className="stroke-indigo-500 transition-all duration-300 pointer-events-none"
            strokeWidth="5"
            fill="transparent"
            strokeDasharray={2 * Math.PI * 78}
            strokeDashoffset={2 * Math.PI * 78 * (1 - strokePercent)}
          />
        </svg>

        {/* Dynamic Display Text panel */}
        <div className="text-center">
          <span className="text-4xl font-mono font-black text-slate-800 dark:text-white tracking-widest block">
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </span>
          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-widest mt-0.5">
            {isRunning ? "FOCUS FLOW" : "PAUSED"}
          </span>
        </div>
      </div>

      {/* Clock Navigation controls triggers */}
      <div className="flex items-center gap-3.5 w-full justify-center mb-5 border-b border-slate-100 dark:border-slate-800/40 pb-4">
        <button
          id="pomodoro-reset-btn"
          onClick={handleReset}
          className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-500 dark:text-slate-300 transition-all hover:scale-105"
          title="Reset Pomodoro Timer"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        <button
          id="pomodoro-toggle-btn"
          onClick={handleStartStop}
          className="py-3.5 px-8 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-purple-600 hover:brightness-115 text-white shadow-xl hover:shadow-indigo-500/20 font-black text-xs transition-all tracking-widest flex items-center gap-2 hover:scale-[1.03] active:scale-[0.98]"
        >
          {isRunning ? (
            <>
              <Pause className="w-4.5 h-4.5 fill-white" />
              <span>PAUSE FLOW</span>
            </>
          ) : (
            <>
              <Play className="w-4.5 h-4.5 fill-white" />
              <span>START FLOW</span>
            </>
          )}
        </button>
      </div>

      {/* Sound deck mixer configurations */}
      <div className="w-full space-y-3.5 text-xs">
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">LOOP BACKGROUND SOUND</label>
          <select
            value={activeSound}
            onChange={(e) => handleSoundChange(e.target.value)}
            className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100"
          >
            {SOUND_PRESETS.map((sndName) => (
              <option key={sndName} value={sndName}>
                {sndName}
              </option>
            ))}
          </select>
        </div>

        {/* Volume controls */}
        <div className="flex items-center gap-3 bg-slate-50/50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-200/40 dark:border-slate-800/60">
          <button
            onClick={toggleMute}
            className={`p-1.5 rounded-lg transition-colors ${
              isMuted
                ? "bg-rose-500/15 text-rose-500"
                : "bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 text-slate-500 dark:text-slate-300"
            }`}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={isMuted ? 0 : volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="flex-1 accent-indigo-550"
          />
        </div>
      </div>

      {/* MULTICOLOR FULLSCREEN IMMERSIVE ZEN PORTAL OVERLAY */}
      {isImmersiveOpen && (
        <div className="fixed inset-0 z-[990] bg-slate-950 flex flex-col items-center justify-between p-8 select-none overflow-hidden">
          
          {/* Animated floating kinetic particle background using CSS shadows */}
          <div className="absolute inset-0 z-0 opacity-15 pointer-events-none">
            <div className="absolute top-10 left-10 w-24 h-24 rounded-full bg-cyan-400 blur-3xl animate-pulse" style={{ animationDuration: "8s" }} />
            <div className="absolute bottom-20 right-10 w-32 h-32 rounded-full bg-indigo-500 blur-3xl animate-pulse" style={{ animationDuration: "10s" }} />
            <div className="absolute top-1/2 left-1/3 w-40 h-40 rounded-full bg-purple-500 blur-3xl animate-pulse" style={{ animationDuration: "12s" }} />
          </div>

          {/* Header row */}
          <div className="relative z-10 w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-indigo-400 animate-pulse" />
              <span className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">
                AuraPlan Zen Portal
              </span>
            </div>
            
            <button
              id="immersive-focus-close"
              onClick={() => setIsImmersiveOpen(false)}
              className="p-2.5 rounded-full border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Concentric center clock */}
          <div className="relative z-10 flex flex-col items-center justify-center text-center">
            {/* Spinning focal icon */}
            <div className="relative w-72 h-72 flex items-center justify-center rounded-full border-2 border-indigo-500/10 mb-8">
              <div
                className="absolute inset-[3px] rounded-full border border-dashed border-sky-400/20 animate-spin"
                style={{ animationDuration: "120s" }}
              />
              
              <div>
                <span className="text-7xl font-mono font-black text-white tracking-widest block drop-shadow-md">
                  {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
                </span>
                
                <span className="text-[11px] font-extrabold tracking-widest text-sky-400 uppercase block mt-2">
                  {isRunning ? "DEEP FOCUS ACTIVE" : "FLOW IDLE"}
                </span>
                
                <span className="text-[10px] text-slate-400/70 block mt-1 font-mono hover:text-indigo-400">
                  🔊 Ambient: {activeSound}
                </span>
              </div>
            </div>

            {/* Immersive controls row */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleReset}
                className="py-3 px-6 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-slate-800 font-bold transition-all text-xs"
              >
                Reset Interval
              </button>

              <button
                onClick={handleStartStop}
                className="py-3 px-10 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 text-white font-extrabold text-xs tracking-widest shadow-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                {isRunning ? "PAUSE FLOW" : "START FLOW"}
              </button>
            </div>
          </div>

          {/* Footer prompt quote row */}
          <div className="relative z-10 w-full text-center">
            <p className="text-xs text-slate-500 italic font-mono max-w-sm mx-auto">
              &ldquo;Focus and simplicity. Once you get there, you can move mountains.&rdquo; &mdash; Zen Proverb
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
