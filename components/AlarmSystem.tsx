"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Bell, BellOff, Trash2, Plus, Volume2, X, Play, Clock, Sparkles, Edit2,
  Smartphone, TrendingUp, Music, Waves, CloudRain, AlertTriangle,
  Trees, Wind, Coffee, Zap, Gamepad, Activity, Megaphone, BellRing, Volume1,
  Heart, Search, UploadCloud, ChevronRight, Check
} from "lucide-react";
import { Alarm } from "../lib/types";
import { synth, soundDb, PRESET_SOUNDS, PresetSound } from "../lib/audio-synth";

interface AlarmSystemProps {
  alarms: Alarm[];
  onSaveAlarms: (alarms: Alarm[]) => void;
  onAddActivity: (text: string, type: "alarm" | "task" | "pomodoro" | "badge") => void;
  onUnlockBadge: (badgeId: string) => void;
}

// Map sounds to visual metadata pairs
const SOUND_METADATA: Record<string, { emoji: string; description: string; category: string; icon: string }> = {
  // 5 Disturbing iPhone Alarms
  "iPhone Radar Style": { emoji: "📱", description: "Loud, aggressive attention-grabbing pulses. Classic radar alarm.", category: "Smartphone", icon: "Smartphone" },
  "iPhone Marimba Style": { emoji: "🎹", description: "Bright wooden marimba mallets repeating rapidly. High alert waking.", category: "Smartphone", icon: "Smartphone" },
  "iPhone Classic Bell": { emoji: "🔔", description: "Continuous metallic firebell clangs. Guaranteed wakeup.", category: "Classic", icon: "BellRing" },
  "iPhone Presto Style": { emoji: "📈", description: "Ultra rapid dual-tone electronic warnings looping at peak pace.", category: "Smartphone", icon: "Activity" },
  "iPhone Signal Style": { emoji: "🚨", description: "Uncomfortable sweeping dual-frequency synthesizer sirens.", category: "Urgent", icon: "AlertTriangle" },

  // 5 Chill Alarms
  "Android Fresh Start Style": { emoji: "🌅", description: "Progressive comforting chords with gradual rise in intensity.", category: "Smartphone", icon: "Sparkles" },
  "Morning Birds": { emoji: "🐦", description: "Refreshing procedurally generated countryside bird chirps.", category: "Nature", icon: "Twitter" },
  "Soft Piano": { emoji: "🎶", description: "Smooth melodic pentatonic ambient piano chords.", category: "Relaxing", icon: "Music" },
  "Gentle Chime": { emoji: "🎐", description: "Crisp comfortable metallic chimes decaying gracefully.", category: "Classic", icon: "Bell" },
  "Ocean Waves": { emoji: "🌊", description: "Rolling low ocean waves accompanied by soft breeze filters.", category: "Nature", icon: "Waves" },
};

export default function AlarmSystem({
  alarms,
  onSaveAlarms,
  onAddActivity,
  onUnlockBadge,
}: AlarmSystemProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAlarmId, setEditingAlarmId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("08:00");
  const [newRepeatType, setNewRepeatType] = useState<Alarm["repeatType"]>("once");
  const [newRepeatDays, setNewRepeatDays] = useState<number[]>([]); // 0-6 days
  const [newSound, setNewSound] = useState("Gentle Chime");
  const [newVolume, setNewVolume] = useState(0.7);

  // Trigger State
  const [activeTrigger, setActiveTrigger] = useState<Alarm | null>(null);
  const [countdownText, setCountdownText] = useState("");

  // Boutique Sound selection states
  const [showSoundBoutique, setShowSoundBoutique] = useState(false);
  const [boutiqueSearch, setBoutiqueSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [favoriteSounds, setFavoriteSounds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      const savedFavs = localStorage.getItem("focusflow-favorite-sounds");
      if (savedFavs) {
        try {
          return JSON.parse(savedFavs);
        } catch (e) {}
      }
    }
    return [];
  });
  const [customSounds, setCustomSounds] = useState<any[]>([]);
  const [currentTestSound, setCurrentTestSound] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initial load custom uploads on mount asynchronously
  useEffect(() => {
    const loadCustom = async () => {
      try {
        const loaded = await soundDb.getAll();
        setTimeout(() => {
          setCustomSounds(loaded);
          // Write each data URL base64 paths mapping to localStorage for the play engine background
          loaded.forEach((snd) => {
            localStorage.setItem(`custom-path-${snd.id}`, snd.dataUrl);
          });
        }, 0);
      } catch (err) {
        console.warn("Failed to retrieve custom sound uploads:", err);
      }
    };
    loadCustom();
  }, []);

  // Periodical Alarm Condition Check (every second)
  useEffect(() => {
    const checkAlarms = setInterval(() => {
      if (activeTrigger) return; // Prevent overlapping triggers if already chiming

      const now = new Date();
      const currentHHMM = now.toTimeString().substring(0, 5); // "14:25"
      const currentDay = now.getDay(); // 0 is Sunday, 1 is Monday ...

      // Find if any alarm is triggered
      const triggeredAlarm = alarms.find((alarm) => {
        if (!alarm.enabled) return false;

        // Verify repeat types
        let dayMatches = false;
        if (alarm.repeatType === "once") {
          dayMatches = true;
        } else if (alarm.repeatType === "daily") {
          dayMatches = true;
        } else if (alarm.repeatType === "weekdays") {
          dayMatches = [1, 2, 3, 4, 5].includes(currentDay);
        } else if (alarm.repeatType === "weekends") {
          dayMatches = [0, 6].includes(currentDay);
        } else if (alarm.repeatType === "custom") {
          dayMatches = alarm.repeatDays.includes(currentDay);
        }

        // Check if there is a snooze countdown
        if (alarm.snoozedUntil) {
          const snoozeTime = new Date(alarm.snoozedUntil);
          return now >= snoozeTime;
        }

        // Normal trigger matching hour and sec = 00
        return dayMatches && alarm.time === currentHHMM && now.getSeconds() === 0;
      });

      if (triggeredAlarm) {
        const updated = alarms.map((alarm) => {
          if (alarm.id === triggeredAlarm.id) {
            const resetAlarm = { ...alarm };
            if (resetAlarm.snoozedUntil) {
              delete resetAlarm.snoozedUntil;
            }
            if (alarm.repeatType === "once") {
              resetAlarm.enabled = false;
            }
            return resetAlarm;
          }
          return alarm;
        });

        setActiveTrigger(triggeredAlarm);
        
        // Fetch custom base64 paths if it's user uploaded
        const isCustom = triggeredAlarm.soundType.startsWith("custom-");
        const customUrl = isCustom ? localStorage.getItem(`custom-path-${triggeredAlarm.soundType}`) || undefined : undefined;
        
        synth.playSound(triggeredAlarm.soundType, triggeredAlarm.volume, true, customUrl);
        onSaveAlarms(updated);

        // Track badges for early morning waking
        const triggerHour = parseInt(triggeredAlarm.time.split(":")[0]);
        if (triggerHour < 8) {
          onUnlockBadge("badge-1"); // Sunrise Early Waker
        }
      }
    }, 1000);

    return () => clearInterval(checkAlarms);
  }, [alarms, activeTrigger, onSaveAlarms, onUnlockBadge]);

  // Compute countdown to nearest upcoming alarm
  useEffect(() => {
    const computeCountdown = () => {
      const activeAlarms = alarms.filter((a) => a.enabled);
      if (activeAlarms.length === 0) {
        setCountdownText("No active alarms scheduled.");
        return;
      }

      const now = new Date();
      let soonestDiff = Infinity;
      let soonestAlarmName = "";

      activeAlarms.forEach((alarm) => {
        const [aH, aM] = alarm.time.split(":").map(Number);
        let target = new Date();
        target.setHours(aH, aM, 0, 0);

        if (target <= now) {
          target.setDate(target.getDate() + 1);
        }

        const diff = target.getTime() - now.getTime();
        if (diff < soonestDiff) {
          soonestDiff = diff;
          soonestAlarmName = alarm.title;
        }
      });

      if (soonestDiff !== Infinity) {
        const totalMin = Math.ceil(soonestDiff / 60000);
        const hours = Math.floor(totalMin / 60);
        const mins = totalMin % 60;
        if (hours === 0) {
          setCountdownText(`"${soonestAlarmName}" triggers in ${mins}m`);
        } else {
          setCountdownText(`"${soonestAlarmName}" triggers in ${hours}h ${mins}m`);
        }
      }
    };

    computeCountdown();
    const interval = setInterval(computeCountdown, 30000); // refresh every 30 seconds
    return () => clearInterval(interval);
  }, [alarms]);

  const handleOpenAdd = () => {
    setEditingAlarmId(null);
    setNewTitle("");
    setNewTime("08:00");
    setNewRepeatType("once");
    setNewRepeatDays([]);
    setNewSound("Gentle Chime");
    setNewVolume(0.7);
    setShowAddForm(true);
  };

  const handleOpenEdit = (alarm: Alarm) => {
    setEditingAlarmId(alarm.id);
    setNewTitle(alarm.title);
    setNewTime(alarm.time);
    setNewRepeatType(alarm.repeatType);
    setNewRepeatDays(alarm.repeatDays || []);
    setNewSound(alarm.soundType);
    setNewVolume(alarm.volume);
    setShowAddForm(true);
  };

  const handleSubmitAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTime) return;

    if (editingAlarmId) {
      const updated = alarms.map((alarm) => {
        if (alarm.id === editingAlarmId) {
          return {
            ...alarm,
            title: newTitle.trim() || "Untitled Alarm",
            time: newTime,
            repeatType: newRepeatType,
            repeatDays: newRepeatDays,
            soundType: newSound,
            volume: newVolume,
          };
        }
        return alarm;
      });
      onSaveAlarms(updated);
      onAddActivity(`Updated alarm: '${newTitle.trim() || 'Untitled Alarm'}' at ${newTime}`, "alarm");
    } else {
      const newAlarm: Alarm = {
        id: "alarm-" + Date.now(),
        title: newTitle.trim() || "Untitled Alarm",
        time: newTime,
        repeatType: newRepeatType,
        repeatDays: newRepeatDays,
        enabled: true,
        soundType: newSound,
        volume: newVolume,
        snoozeCount: 0,
      };

      const updated = [...alarms, newAlarm];
      onSaveAlarms(updated);
      onAddActivity(`Created alarm: '${newAlarm.title}' at ${newAlarm.time}`, "alarm");

      const uniqueSounds = new Set(updated.map((a) => a.soundType));
      if (uniqueSounds.size >= 5) {
        onUnlockBadge("badge-4"); // Audio Explorer
      }
    }

    setNewTitle("");
    setNewTime("08:00");
    setNewRepeatType("once");
    setNewRepeatDays([]);
    setEditingAlarmId(null);
    setShowAddForm(false);
  };

  const toggleAlarmEnabled = (id: string) => {
    const updated = alarms.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a));
    onSaveAlarms(updated);
    const target = alarms.find((a) => a.id === id);
    if (target) {
      onAddActivity(`${target.enabled ? "Disabled" : "Enabled"} alarm: '${target.title}'`, "alarm");
    }
  };

  const deleteAlarm = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = alarms.filter((a) => a.id !== id);
    onSaveAlarms(updated);
    onAddActivity("Deleted an alarm configuration.", "alarm");
  };

  const testPreviewSound = (sName: string, vol: number) => {
    const isCustom = sName.startsWith("custom-");
    const customUrl = isCustom ? localStorage.getItem(`custom-path-${sName}`) || undefined : undefined;
    
    // Stop if clicking currently playing sound
    if (currentTestSound === sName) {
      synth.stopAll();
      setCurrentTestSound(null);
    } else {
      synth.playSound(sName, vol, false, customUrl);
      setCurrentTestSound(sName);
      onUnlockBadge("badge-4"); // Audio explorer badge progress
    }
  };

  const handleSnooze = () => {
    if (!activeTrigger) return;
    synth.stopAll();

    const snoozeMinutes = 5;
    const snoozeTime = new Date();
    snoozeTime.setMinutes(snoozeTime.getMinutes() + snoozeMinutes);

    const updated = alarms.map((alarm) => {
      if (alarm.id === activeTrigger.id) {
        return {
          ...alarm,
          snoozeCount: alarm.snoozeCount + 1,
          snoozedUntil: snoozeTime.toISOString(),
        };
      }
      return alarm;
    });

    onSaveAlarms(updated);
    onAddActivity(`Snoozed alarm '${activeTrigger.title}' for 5 minutes.`, "alarm");
    setActiveTrigger(null);
  };

  const handleDismiss = () => {
    if (!activeTrigger) return;
    synth.stopAll();

    const updated = alarms.map((alarm) => {
      if (alarm.id === activeTrigger.id) {
        const clean = { ...alarm, snoozeCount: 0 };
        delete clean.snoozedUntil;
        return clean;
      }
      return alarm;
    });

    onSaveAlarms(updated);
    onAddActivity(`Dismissed alarm '${activeTrigger.title}'.`, "alarm");
    setActiveTrigger(null);
  };

  const toggleDaySelection = (day: number) => {
    if (newRepeatDays.includes(day)) {
      setNewRepeatDays(newRepeatDays.filter((d) => d !== day));
    } else {
      setNewRepeatDays([...newRepeatDays, day]);
    }
  };

  // Sound Boutique Helpers & Filters
  const handleToggleFavorite = (soundId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    let updated: string[];
    if (favoriteSounds.includes(soundId)) {
      updated = favoriteSounds.filter((id) => id !== soundId);
    } else {
      updated = [...favoriteSounds, soundId];
    }
    setFavoriteSounds(updated);
    localStorage.setItem("focusflow-favorite-sounds", JSON.stringify(updated));
  };

  const handleCustomUpload = async (file: File) => {
    const validExtensions = [".mp3", ".wav", ".ogg"];
    const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    
    if (!validExtensions.includes(extension)) {
      alert("Unsupported file format! Please select an MP3, WAV, or OGG track.");
      return;
    }

    if (file.size > 15 * 1024 * 1024) { // 15MB absolute ceiling
      alert("File size exceeds 15MB limit. Please select a shorter alarm sound clip.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      const soundId = "custom-" + Date.now();
      const soundName = file.name.replace(/\.[^/.]+$/, ""); // Strip extension
      
      const newCustom = {
        id: soundId,
        name: soundName,
        category: "Custom" as const,
        dataUrl,
        size: (file.size / 1024).toFixed(1) + " KB",
        icon: "Music",
        description: "User uploaded alarm soundtrack clip.",
        isCustom: true,
      };

      try {
        await soundDb.save(newCustom);
        setCustomSounds((prev) => [...prev, newCustom]);
        localStorage.setItem(`custom-path-${soundId}`, dataUrl);
        setNewSound(soundId);
        onAddActivity(`Uploaded custom sound: ${soundName}`, "alarm");
      } catch (err) {
        console.error("IndexedDB store error:", err);
        alert("Failed to write voice file. Workspace browser sandbox storage limit reached.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteCustomSound = async (soundId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this custom sound track?")) {
      try {
        await soundDb.delete(soundId);
        setCustomSounds((prev) => prev.filter((s) => s.id !== soundId));
        localStorage.removeItem(`custom-path-${soundId}`);
        if (newSound === soundId) {
          setNewSound("Gentle Chime");
        }
        if (currentTestSound === soundId) {
          synth.stopAll();
          setCurrentTestSound(null);
        }
      } catch (err) {
        console.error("IndexedDB delete error:", err);
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleCustomUpload(e.dataTransfer.files[0]);
    }
  };

  // Get Sound icon helper matching our 20 types
  const getSoundIcon = (soundName: string, isCustom = false) => {
    if (isCustom) return <Music className="w-4 h-4 text-pink-500" />;
    const meta = SOUND_METADATA[soundName];
    if (!meta) return <Music className="w-4 h-4 text-slate-400" />;

    switch (meta.icon) {
      case "Smartphone": return <Smartphone className="w-4 h-4 text-amber-500" />;
      case "Sparkles": return <Sparkles className="w-4 h-4 text-emerald-500" />;
      case "TrendingUp": return <TrendingUp className="w-4 h-4 text-indigo-500" />;
      case "Twitter": return <Bell className="w-4 h-4 text-sky-400" />; // Fallback clean twitter to bell
      case "Music": return <Music className="w-4 h-4 text-indigo-500" />;
      case "Bell": return <Bell className="w-4 h-4 text-emerald-500" />;
      case "Waves": return <Waves className="w-4 h-4 text-blue-500" />;
      case "CloudRain": return <CloudRain className="w-4 h-4 text-teal-400" />;
      case "Clock": return <Clock className="w-4 h-4 text-rose-500" />;
      case "AlertTriangle": return <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />;
      case "Trees": return <Trees className="w-4 h-4 text-emerald-600" />;
      case "Wind": return <Wind className="w-4 h-4 text-teal-300" />;
      case "Coffee": return <Coffee className="w-4 h-4 text-amber-700" />;
      case "Zap": return <Zap className="w-4 h-4 text-yellow-500" />;
      case "Gamepad": return <Gamepad className="w-4 h-4 text-purple-500" />;
      case "Activity": return <Activity className="w-4 h-4 text-indigo-500" />;
      case "Megaphone": return <Megaphone className="w-4 h-4 text-rose-500" />;
      case "BellRing": return <BellRing className="w-4 h-4 text-orange-500" />;
      case "Volume2": return <Volume2 className="w-4 h-4 text-sky-500" />;
      case "Cpu": return <Zap className="w-4 h-4 text-sky-400" />;
      default: return <Music className="w-4 h-4 text-indigo-500" />;
    }
  };

  // Get sound visual representation
  const getSoundEmoji = (sName: string) => {
    if (sName.startsWith("custom-")) return "🎙️";
    return SOUND_METADATA[sName]?.emoji || "🔔";
  };

  const getSoundDescription = (sName: string) => {
    if (sName.startsWith("custom-")) {
      const match = customSounds.find((cs) => cs.id === sName);
      return match ? `Uploaded custom audio track: ${match.size}` : "Custom uploaded sound.";
    }
    return SOUND_METADATA[sName]?.description || "High-fidelity alarm chime preset.";
  };

  const getSoundCategory = (sName: string) => {
    if (sName.startsWith("custom-")) return "Custom";
    return SOUND_METADATA[sName]?.category || "Classic";
  };

  // Filtered boutique sounds computed list
  const allAvailableBoutiqueSounds = [
    ...PRESET_SOUNDS,
    ...customSounds.map((cs) => ({
      id: cs.id,
      name: cs.name,
      category: "Custom" as const,
      icon: "Music",
      description: cs.description + ` (${cs.size})`,
      isCustom: true,
    })),
  ];

  const filteredBoutiqueSounds = allAvailableBoutiqueSounds.filter((sound) => {
    const matchesSearch = sound.name.toLowerCase().includes(boutiqueSearch.toLowerCase()) || 
                          sound.description.toLowerCase().includes(boutiqueSearch.toLowerCase());
    
    const isFavorite = favoriteSounds.includes(sound.id);

    if (selectedCategory === "All") {
      return matchesSearch;
    } else if (selectedCategory === "Favorites") {
      return isFavorite && matchesSearch;
    } else if (selectedCategory === "Custom") {
      return sound.isCustom && matchesSearch;
    } else {
      return sound.category === selectedCategory && matchesSearch;
    }
  });

  const daysLabel = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const categoriesList = ["All", "Favorites", "Classic", "Nature", "Smartphone", "Relaxing", "Urgent", "Custom"];

  return (
    <div id="alarm-center" className="p-5 rounded-2xl border border-slate-200/50 dark:border-indigo-950/60 bg-white/80 dark:bg-[#0c152d]/85 backdrop-blur-xl shadow-xl relative overflow-hidden">
      
      {/* Visual countdown overlay banner */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/50">
        <div>
          <h2 className="text-sm font-bold tracking-wider text-slate-400 dark:text-slate-300 uppercase">
            Smart Alarms
          </h2>
          <p className="text-[11px] font-mono text-indigo-500 font-bold mt-0.5">
            {countdownText}
          </p>
        </div>
        
        <button
          id="add-alarm-trigger"
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 hover:scale-105 active:scale-95 text-slate-800 dark:text-slate-100 text-[11px] font-bold transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Alarm</span>
        </button>
      </div>

      {showAddForm && (
        <div className="mb-5 p-4 rounded-xl border border-dashed border-indigo-200 dark:border-indigo-800 bg-indigo-50/10 dark:bg-indigo-950/10 space-y-3.5 animate-in slide-in-from-top duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-widest flex items-center gap-1">
              <Clock className="w-4 h-4 text-indigo-500" /> {editingAlarmId ? "Modify Scheduled Alarm" : "Configure Alarm Setup"}
            </h3>
            <button
              onClick={() => {
                setShowAddForm(false);
                setEditingAlarmId(null);
              }}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <form onSubmit={handleSubmitAlarm} className="space-y-3 text-xs">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-300 mb-1">ALARM TITLE</label>
              <input
                type="text"
                placeholder="Morning Routine, Work Prep..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-300 mb-1">TRIGGER TIME</label>
                <input
                  type="time"
                  required
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 font-mono"
                />
              </div>
              
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-300 mb-1">INTERVAL</label>
                <select
                  value={newRepeatType}
                  onChange={(e) => setNewRepeatType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100"
                >
                  <option value="once">Once</option>
                  <option value="daily">Daily</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="weekends">Weekends</option>
                  <option value="custom">Custom Days</option>
                </select>
              </div>
            </div>

            {newRepeatType === "custom" && (
              <div className="space-y-1 animate-in fade-in duration-200">
                <label className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-300">CHOOSE DAYS</label>
                <div className="flex gap-1 flex-wrap">
                  {daysLabel.map((day, i) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDaySelection(i)}
                      className={`px-2 py-1 rounded text-[10px] font-bold transition-colors ${
                        newRepeatDays.includes(i)
                          ? "bg-indigo-550 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Premium Sound boutique selector trigger row */}
            <div className="col-span-2 space-y-1">
              <div className="flex justify-between items-center">
                <label className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-300">Selected Sound & Volume</label>
                <button
                  type="button"
                  onClick={() => setShowSoundBoutique(true)}
                  className="text-[10px] font-bold text-indigo-550 hover:underline dark:text-indigo-400 flex items-center gap-0.5"
                >
                  Browse Library <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              <div className="flex gap-3 items-center">
                <button
                  type="button"
                  onClick={() => setShowSoundBoutique(true)}
                  className="flex-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 text-left flex items-center justify-between hover:border-indigo-500 hover:bg-slate-100/50 dark:hover:bg-slate-805/40 transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-base select-none leading-none">{getSoundEmoji(newSound)}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 dark:text-slate-100 truncate text-xs">
                        {newSound.startsWith("custom-")
                          ? (customSounds.find((cs) => cs.id === newSound)?.name || "Uploaded track")
                          : newSound}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] font-mono font-bold text-indigo-500 uppercase tracking-widest px-1.5 py-0.5 rounded-md bg-indigo-500/10">
                    Change
                  </span>
                </button>

                <div className="flex flex-col items-center gap-1 text-right shrink-0">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={newVolume}
                      onChange={(e) => setNewVolume(parseFloat(e.target.value))}
                      className="w-16 accent-indigo-500 h-1 rounded"
                    />
                    <button
                      type="button"
                      title="Preview Sound"
                      onClick={() => testPreviewSound(newSound, newVolume)}
                      className={`p-1.5 rounded-lg border transition-all ${
                        currentTestSound === newSound
                          ? "bg-indigo-550 text-white animate-pulse"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-indigo-500"
                      }`}
                    >
                      {currentTestSound === newSound ? <Volume2 className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <span className="text-[9px] font-mono text-slate-400 font-bold">Vol: {Math.round(newVolume * 100)}%</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold rounded-xl shadow-md hover:brightness-110 active:scale-[0.98] transition-all"
            >
              {editingAlarmId ? "Update Scheduled Alarm" : "Save Scheduled Lock"}
            </button>
          </form>
        </div>
      )}

      {/* Alarms Display List */}
      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
        {alarms.map((alarm) => (
          <div
            key={alarm.id}
            className={`p-3.5 rounded-xl border transition-all duration-300 ${
              alarm.enabled
                ? "bg-gradient-to-r from-indigo-50/20 to-indigo-100/10 border-indigo-250/50 dark:from-indigo-950/20 dark:to-indigo-500/5 dark:border-indigo-500/30"
                : "bg-slate-50/40 border-slate-200/50 dark:bg-slate-900/20 dark:border-slate-800/60 opacity-60"
            } flex items-center justify-between group hover:shadow-md`}
          >
            <div className="flex gap-3 items-center min-w-0 flex-1">
              <button
                onClick={() => toggleAlarmEnabled(alarm.id)}
                className={`p-2 rounded-xl transition-all shrink-0 ${
                  alarm.enabled
                    ? "bg-indigo-550 text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                }`}
              >
                {alarm.enabled ? <Bell className="w-4.5 h-4.5" /> : <BellOff className="w-4.5 h-4.5" />}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl font-mono font-bold text-slate-800 dark:text-slate-100 leading-none">
                    {alarm.time}
                  </span>
                  
                  {alarm.snoozedUntil && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500 text-amber-500 animate-pulse">
                      Snoozed ({alarm.snoozeCount})
                    </span>
                  )}
                </div>
                
                <p className="text-xs font-semibold text-slate-600 dark:text-teal-350 truncate mt-1">
                  {alarm.title}
                </p>

                <div className="flex flex-wrap gap-1 mt-1.5 items-center">
                  <span className="text-[9px] font-bold text-indigo-500 px-1 py-0.2 rounded-full border border-indigo-500/20 bg-indigo-500/5 uppercase font-mono">
                    {alarm.repeatType === "once" && "Once"}
                    {alarm.repeatType === "daily" && "Daily"}
                    {alarm.repeatType === "weekdays" && "Weekdays"}
                    {alarm.repeatType === "weekends" && "Weekends"}
                    {alarm.repeatType === "custom" && "Custom"}
                  </span>
                  <span className="text-[9px] text-slate-400 dark:text-teal-300 font-bold px-1 font-mono hover:text-indigo-500 truncate max-w-[140px] flex items-center gap-1">
                    <span>🔊</span> <span className="truncate">{alarm.soundType.startsWith("custom-") ? customSounds.find(cs => cs.id === alarm.soundType)?.name || "Uploaded Alarm" : alarm.soundType}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0 ml-2">
              <button
                title="Edit alarm settings"
                onClick={() => handleOpenEdit(alarm)}
                className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                title="Preview sound"
                onClick={() => testPreviewSound(alarm.soundType, alarm.volume)}
                className={`p-1.5 rounded-lg transition-all ${
                  currentTestSound === alarm.soundType
                    ? "text-indigo-500 bg-indigo-500/10 animate-pulse"
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 opacity-0 group-hover:opacity-100"
                }`}
              >
                {currentTestSound === alarm.soundType ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                id={`delete-alarm-${alarm.id}`}
                onClick={(e) => deleteAlarm(alarm.id, e)}
                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                title="Remove alarm lock"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* MODERN MULTI-MODULE SOUND BOUTIQUE MODAL */}
      {showSoundBoutique && (
        <div className="fixed inset-0 z-[2000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-indigo-950 bg-white dark:bg-[#0c152d] shadow-2xl p-5 text-slate-900 dark:text-white flex flex-col max-h-[80vh]">
            
            {/* Header section with closing button in card */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-indigo-500" /> Select Alarm Sound
              </h3>
              <button
                onClick={() => {
                  synth.stopAll();
                  setCurrentTestSound(null);
                  setShowSoundBoutique(false);
                }}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-100 transition-colors"
                title="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick volume control slider in modal */}
            <div className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/60 my-3 shrink-0">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">Preview Volume</span>
              <div className="flex items-center gap-2 flex-1 justify-end">
                <Volume1 className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={newVolume}
                  onChange={(e) => setNewVolume(parseFloat(e.target.value))}
                  className="w-24 accent-indigo-500"
                />
                <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 min-w-[28px] text-right">
                  {Math.round(newVolume * 100)}%
                </span>
              </div>
            </div>

            {/* Custom Sound Upload dropzone / trigger */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`mb-3 p-3 rounded-xl border border-dashed text-center cursor-pointer transition-all shrink-0 ${
                isDragActive
                  ? "border-indigo-500 bg-indigo-500/5 dark:bg-indigo-950/15 text-indigo-500 animate-pulse"
                  : "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/20 hover:bg-slate-100/55 dark:hover:bg-slate-900/10 text-slate-500 hover:text-indigo-550"
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleCustomUpload(e.target.files[0]);
                  }
                }}
                accept="audio/mp3, audio/mpeg, audio/wav, audio/ogg"
                className="hidden"
              />
              <div className="flex items-center justify-center gap-1.5">
                <UploadCloud className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Add Sound File (.mp3, .wav, .ogg)</span>
              </div>
              <p className="text-[9px] text-slate-450 dark:text-slate-400 mt-0.5">Click or drag & drop to upload (Max 15MB)</p>
            </div>

            {/* SINGLE LIST OF ALARMS */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 min-h-0 py-1">
              {allAvailableBoutiqueSounds.map((sound) => {
                const isSelected = newSound === sound.id;
                const isPlaying = currentTestSound === sound.id;
                const isFav = favoriteSounds.includes(sound.id);
                const emoji = getSoundEmoji(sound.id);

                return (
                  <div
                    key={sound.id}
                    onClick={() => {
                      setNewSound(sound.id);
                      testPreviewSound(sound.id, newVolume);
                    }}
                    className={`p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-between group ${
                      isSelected
                        ? "bg-indigo-500/10 dark:bg-indigo-950/45 border-indigo-500/80 font-bold"
                        : "bg-slate-50/50 dark:bg-slate-900/40 hover:bg-slate-150/50 dark:hover:bg-slate-800/40 border-slate-100 dark:border-slate-800/80"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          testPreviewSound(sound.id, newVolume);
                        }}
                        className={`p-1.5 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                          isPlaying
                            ? "bg-indigo-550 text-white animate-pulse"
                            : "bg-white dark:bg-slate-950 text-slate-500 dark:text-slate-400 group-hover:text-indigo-550 border border-slate-150 dark:border-slate-800/50"
                        }`}
                      >
                        {isPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>

                      <span className="text-xs text-slate-850 dark:text-slate-100 truncate flex items-center gap-1.5 select-none leading-none">
                        <span>{emoji}</span>
                        <span className="truncate">{sound.name}</span>
                        {sound.isCustom && (
                          <span className="text-[8px] font-bold text-pink-500 dark:text-pink-400 tracking-wider font-mono">Custom</span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-indigo-550 dark:text-indigo-455 font-black" />
                      )}
                      
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFavorite(sound.id, e);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all opacity-80 hover:opacity-100"
                        title={isFav ? "Remove from Favorites" : "Add to Favorites"}
                      >
                        <Heart className={`w-3.5 h-3.5 transition-transform active:scale-125 ${isFav ? "fill-rose-500 text-rose-500 scale-105" : "text-slate-350 dark:text-slate-500"}`} />
                      </button>

                      {sound.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCustomSound(sound.id, e);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 dark:hover:bg-red-500/20 transition-all"
                          title="Delete Custom Sound"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer actions inside the modal Card */}
            <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2 shrink-0 mt-3">
              <button
                type="button"
                onClick={() => {
                  synth.stopAll();
                  setCurrentTestSound(null);
                  setShowSoundBoutique(false);
                }}
                className="px-3.5 py-2 text-xs font-bold rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                Close
              </button>
              
              <button
                type="button"
                onClick={() => {
                  synth.stopAll();
                  setCurrentTestSound(null);
                  setShowSoundBoutique(false);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-indigo-550 rounded-xl hover:brightness-110 active:scale-[0.98] shadow-md transition-all flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Keep Selected
              </button>
            </div>

          </div>
        </div>
      )}

      {/* FULL-SCREEN TRIGGER OVERLAY MODAL */}
      {activeTrigger && (
        <div className="fixed inset-0 z-[3000] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-white text-center select-none overflow-hidden">
          
          {/* Breathing ambient sound concentric wave animations */}
          <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none opacity-25">
            <div className="w-[300px] h-[300px] rounded-full border border-teal-500 animate-ping" />
            <div className="absolute w-[500px] h-[500px] rounded-full border border-indigo-500 animate-ping" style={{ animationDelay: "1s" }} />
            <div className="absolute w-[700px] h-[700px] rounded-full border border-purple-500 animate-ping" style={{ animationDelay: "2s" }} />
          </div>

          <div className="relative z-10 max-w-md w-full space-y-8 animate-in fade-in zoom-in duration-300">
            <div className="flex justify-center">
              <div className="p-5 bg-gradient-to-tr from-sky-500 via-indigo-500 to-purple-600 rounded-3xl animate-bounce">
                <Bell className="w-14 h-14 text-white" />
              </div>
            </div>

            <div>
              <p className="text-sm font-bold tracking-widest text-sky-400 uppercase">
                ALARM RINGING NOW
              </p>
              <h2 className="text-4xl font-extrabold tracking-tight mt-2 text-slate-100 bg-gradient-to-r from-sky-300 to-indigo-200 bg-clip-text">
                {activeTrigger.title}
              </h2>
              <div className="text-7xl font-mono font-black mt-4 text-white tracking-widest animate-pulse">
                {activeTrigger.time}
              </div>
              
              <div className="mx-auto max-w-[280px] p-2.5 rounded-2xl bg-white/5 border border-white/10 mt-5 flex items-center gap-2.5 justify-center text-left">
                <span className="text-2xl leading-none select-none">{getSoundEmoji(activeTrigger.soundType)}</span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-indigo-200 truncate">{activeTrigger.soundType.startsWith("custom-") ? customSounds.find(cs => cs.id === activeTrigger.soundType)?.name || "Uploaded track" : activeTrigger.soundType}</p>
                  <p className="text-[9px] text-slate-400 truncate leading-snug mt-0.5">{getSoundDescription(activeTrigger.soundType)}</p>
                </div>
              </div>
            </div>

            {/* Actions panel */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleSnooze}
                className="flex-1 py-4 px-6 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold transition-all text-sm active:scale-95"
              >
                Snooze Clock (5m)
              </button>
              <button
                onClick={handleDismiss}
                className="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 shadow-lg text-white font-bold transition-all text-sm active:scale-95 flex items-center justify-center gap-2"
              >
                Dismiss Routine
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
