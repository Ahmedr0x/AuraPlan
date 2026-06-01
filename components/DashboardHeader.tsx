"use client";

import React, { useState, useEffect } from "react";
import { Sun, Moon, CloudSun, CloudRain, Snowflake, Thermometer, Plus, Search, Target, MapPin, CheckCircle, Loader2 } from "lucide-react";

interface HeaderProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onQuickAddTask: (title: string, priority: "High" | "Medium" | "Low") => void;
  completedTasksCount: number;
  totalTasksCount: number;
}

// Simulated regional databases for the real-time weather widget
const simulatedWeather: Record<string, { temp: number; text: string; icon: string }> = {
  "london": { temp: 16, text: "Passing Showers", icon: "rain" },
  "new york": { temp: 24, text: "Partly Cloudy", icon: "cloud-sun" },
  "tokyo": { temp: 22, text: "Clear Sunny Skies", icon: "sun" },
  "san francisco": { temp: 18, text: "Misty Coastal Fog", icon: "cloud-sun" },
  "sydney": { temp: 15, text: "Brisk Moderate Wind", icon: "sun" },
  "paris": { temp: 20, text: "Light Scattered Drizzle", icon: "cloud-sun" },
  "reykjavik": { temp: 4, text: "Fresh Arctic Snowfall", icon: "snow" },
};

// Robust offline dictionary of valid Ethiopian towns, subcities, and global entities
const LOCAL_ETHIOPIAN_TOWNS = [
  "worabe", "addis ababa", "addisababa", "bole", "yeka", "kirkos", "arada", "lideta", 
  "nifas silk lafto", "nifas silk-lafto", "lafto", "kolfe keranio", "kolfe", 
  "gullele", "gulele", "akaki kality", "akaki", "addis ketema", "lemi kura", "lemi",
  "adama", "nazret", "hawassa", "awassa", "bahir dar", "bahirdar", "gondar", "gonder", 
  "mekelle", "mekele", "dire dawa", "diredawa", "dessie", "dese", "jimma", "jima", 
  "harar", "shashemene", "shashamane", "bishoftu", "debre zeyit", "sodo", "wolaita sodo", 
  "arba minch", "arbaminch", "hosaena", "hosanna", "hosana", "welkite", "wolkite", 
  "nekemte", "asosa", "assosa", "gambela", "gambella", "jigjiga", "jijiga", "semera", 
  "debre birhan", "debrebirhan", "debre markos", "debremarkos", "axum", "aksum", "adwa", 
  "dilla", "ambo", "asella", "asela", "butajira", "ziway", "batu", "robe", "robey", 
  "shire", "kombolcha", "woldiya", "debre tabor", "debretabor", "chiro", "goba", "negele", "yirgalem"
];

const LOCAL_WORLD_CITIES = [
  "london", "new york", "tokyo", "san francisco", "sydney", "paris", "reykjavik", "kyoto", "berlin", "nairobi"
];

const LOCAL_COUNTRIES = [
  "ethiopia", "united kingdom", "uk", "united states", "usa", "us", "japan", "france", 
  "iceland", "australia", "germany", "canada", "italy", "spain", "china", "india", 
  "brazil", "russia", "south africa", "egypt", "kenya", "uganda", "sudan", "somalia", 
  "djibouti", "eritrea"
];

// Helper to determine weather for any verified place
const getWeatherForLocation = (location: string): { temp: number; text: string; icon: string } => {
  const norm = location.toLowerCase();
  
  // Direct matches
  if (simulatedWeather[norm]) {
    return simulatedWeather[norm];
  }
  
  // Keyword matches
  for (const key of Object.keys(simulatedWeather)) {
    if (norm.includes(key)) {
      return simulatedWeather[key];
    }
  }

  // Deterministic stable feedback for other verified towns
  let hash = 0;
  for (let i = 0; i < norm.length; i++) {
    hash = norm.charCodeAt(i) + ((hash << 5) - hash);
  }
  hash = Math.abs(hash);

  const conditions = [
    { text: "Clear Sunny Skies", icon: "sun" },
    { text: "Light Scattered Drizzle", icon: "cloud-sun" },
    { text: "Partly Cloudy", icon: "cloud-sun" },
    { text: "Misty Coastal Fog", icon: "cloud-sun" },
    { text: "Fresh Cool Breeze", icon: "sun" },
    { text: "Passing Midday Showers", icon: "rain" },
    { text: "Brisk Moderate Wind", icon: "sun" }
  ];

  const template = conditions[hash % conditions.length];
  
  let baseTemp = 21;
  if (norm.includes("ethiopia")) {
    baseTemp = 20 + (hash % 8); // 20 - 27 °C for stable high altitude Ethiopian cities
  } else {
    baseTemp = 12 + (hash % 15); // 12 - 27 °C
  }

  return {
    temp: baseTemp,
    text: template.text,
    icon: template.icon
  };
};

export default function DashboardHeader({
  theme,
  onToggleTheme,
  onQuickAddTask,
  completedTasksCount,
  totalTasksCount
}: HeaderProps) {
  const [time, setTime] = useState<string>("");
  const [dateStr, setDateStr] = useState<string>("");
  const [cityInput, setCityInput] = useState("");
  const [city, setCity] = useState("Ethiopia, Worabe");
  const [showCitySearch, setShowCitySearch] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("auraplan-city") : null;
    if (saved) {
      setTimeout(() => {
        setCity(saved);
      }, 0);
    }
  }, []);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickPriority, setQuickPriority] = useState<"High" | "Medium" | "Low">("Medium");
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  // Time ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
      setDateStr(
        now.toLocaleDateString("en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const weather = getWeatherForLocation(city);

  const formatLocationInput = (input: string): string => {
    const rawInput = input.trim();
    if (!rawInput) return "";

    const titleCase = (str: string) => {
      return str
        .split(/[\s,.-]+/)
        .map(word => {
          if (!word) return "";
          return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        })
        .filter(Boolean)
        .join(" ");
    };

    if (rawInput.includes(",")) {
      const parts = rawInput.split(",").map(p => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        const partA = titleCase(parts[0]);
        const partB = titleCase(parts[1]);

        const partALower = partA.toLowerCase();
        const partBLower = partB.toLowerCase();

        const isCountryA = LOCAL_COUNTRIES.includes(partALower) || partALower === "ethiopia";
        const isCountryB = LOCAL_COUNTRIES.includes(partBLower) || partBLower === "ethiopia";

        if (isCountryA && !isCountryB) {
          return `${partA}, ${partB}`;
        }
        if (isCountryB && !isCountryA) {
          return `${partB}, ${partA}`;
        }
        return `${partA}, ${partB}`;
      } else if (parts.length === 1) {
        const formatted = titleCase(parts[0]);
        const clean = formatted.toLowerCase();
        if (LOCAL_COUNTRIES.includes(clean)) return formatted;
        return `Ethiopia, ${formatted}`;
      }
    }

    const formattedWord = titleCase(rawInput);
    const cleanLower = formattedWord.toLowerCase();

    if (LOCAL_COUNTRIES.includes(cleanLower)) {
      return formattedWord;
    }

    return `Ethiopia, ${formattedWord}`;
  };

  const isLocallyValid = (formattedString: string): boolean => {
    const clean = formattedString.toLowerCase();
    
    if (clean.includes(",")) {
      const parts = clean.split(",").map(p => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        const country = parts[0];
        const town = parts[1];

        if (country === "ethiopia" && LOCAL_ETHIOPIAN_TOWNS.includes(town)) {
          return true;
        }

        if (LOCAL_COUNTRIES.includes(country) && (LOCAL_WORLD_CITIES.includes(town) || LOCAL_ETHIOPIAN_TOWNS.includes(town))) {
          return true;
        }
      }
    }

    if (LOCAL_COUNTRIES.includes(clean) || LOCAL_ETHIOPIAN_TOWNS.includes(clean) || LOCAL_WORLD_CITIES.includes(clean)) {
      return true;
    }

    return false;
  };

  const validateLocation = async (formattedString: string): Promise<boolean> => {
    if (isLocallyValid(formattedString)) {
      return true;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        try {
          controller.abort();
        } catch (_) {}
      }, 5000);

      const query = encodeURIComponent(formattedString);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1`,
        {
          signal: controller.signal,
          headers: {
            "Accept-Language": "en",
            "User-Agent": "AuraPlan-Weather-Applet"
          }
        }
      );
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        return true;
      }

      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        return true;
      }

      return false;
    } catch (error: any) {
      // Use console.log instead of console.error to keep the browser error console pristine
      console.log("OSM Nominatim validation check bypassed (network, rate-limiting or aborted):", error?.message || error);
      
      // Fallback: If OSM is rate-limited or blocked, we allow names satisfying a minimum letter count
      const cleaned = formattedString.replace(/ethiopia/gi, "").replace(/[^a-zA-Z]/g, "").trim();
      return cleaned.length >= 2;
    }
  };

  const handleCitySearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cityInput.trim();
    if (!trimmed) return;

    setSearchError(null);
    setIsValidating(true);

    const formattedCity = formatLocationInput(trimmed);
    const isValid = await validateLocation(formattedCity);

    setIsValidating(false);

    if (isValid) {
      setCity(formattedCity);
      if (typeof window !== "undefined") {
        localStorage.setItem("auraplan-city", formattedCity);
      }
      setShowCitySearch(false);
      setCityInput("");
    } else {
      setSearchError("Location not found! Check spelling.");
    }
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickTitle.trim()) {
      onQuickAddTask(quickTitle.trim(), quickPriority);
      setQuickTitle("");
      setShowQuickAdd(false);
    }
  };

  return (
    <header className="relative w-full border border-slate-200/50 dark:border-indigo-900/30 pb-5 pt-5 px-6 mb-6 rounded-2xl bg-white/60 dark:bg-gradient-to-br dark:from-[#0b1329]/90 dark:to-[#111e3f]/80 backdrop-blur-md shadow-xl">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Branding & Interactive Dynamic Clock */}
        <div className="flex items-center gap-4">
          <div className="p-2.5 rounded-2xl bg-[#0d2a5c] dark:bg-[#071638] border border-sky-400/30 shadow-md text-sky-400">
            <Target className="w-6 h-6 animate-spin" style={{ animationDuration: "12s" }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-sky-500 via-indigo-505 to-purple-600 bg-clip-text text-transparent">
                AuraPlan
              </h1>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-teal-300/90 font-medium font-mono tracking-wide">
              Unified Workspace Dashboard
            </p>
          </div>
        </div>

        {/* Dynamic Center Clock Display */}
        <div className="flex flex-col items-start md:items-center bg-slate-100/40 dark:bg-[#08183a]/45 px-6 py-2 rounded-2xl border border-slate-200/50 dark:border-sky-500/15 backdrop-blur-sm self-stretch md:self-auto justify-center">
          <div className="text-xl font-mono font-bold tracking-wider text-slate-900 dark:text-sky-200 flex items-center gap-2">
            <span>{time || "00:00:00"}</span>
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          </div>
          <p className="text-[11px] font-semibold text-slate-500 dark:text-teal-400">
            {dateStr || "Loading current date..."}
          </p>
        </div>

        {/* Weather Summary + Controls Right */}
        <div className="flex items-center gap-3 self-end md:self-auto">
          {/* Weather Widget Component */}
          <div className="relative">
            <button
              id="weather-toggle-btn"
              onClick={() => setShowCitySearch(!showCitySearch)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200/70 dark:border-indigo-550/20 bg-white/50 dark:bg-indigo-950/40 text-xs font-semibold text-slate-600 dark:text-indigo-200 hover:bg-slate-100 dark:hover:bg-indigo-900/40 transition-colors"
              title="Click to query different city weather"
            >
              {weather.icon === "rain" && <CloudRain className="w-4 h-4 text-sky-400 animate-bounce" />}
              {weather.icon === "cloud-sun" && <CloudSun className="w-4 h-4 text-amber-500" />}
              {weather.icon === "snow" && <Snowflake className="w-4 h-4 text-cyan-300 animate-spin" />}
              {weather.icon === "sun" && <Sun className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: "10s" }} />}
              <span className="font-mono">{weather.temp}°C</span>
              <span className="opacity-70">in</span>
              <span className="max-w-[80px] truncate underline decoration-dotted">{city}</span>
            </button>

            {showCitySearch && (
              <form
                onSubmit={handleCitySearchSubmit}
                className="absolute right-0 top-10 z-50 p-3.5 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 dark:border-indigo-900 bg-white dark:bg-[#0c152b] shadow-xl animate-in fade-in slide-in-from-top-1 duration-200"
              >
                <div className="text-[11px] text-slate-400 dark:text-indigo-300 font-bold mb-1.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-sky-500" /> CHOOSE STATION (GLOBAL)
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    disabled={isValidating}
                    placeholder="e.g. Worabe, Adama, Tokyo..."
                    value={cityInput}
                    onChange={(e) => {
                      setCityInput(e.target.value);
                      if (searchError) setSearchError(null);
                    }}
                    className="w-full text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-indigo-950/60 bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={isValidating}
                    className="px-2.5 py-1.5 bg-gradient-to-r from-sky-500 to-indigo-500 text-white rounded-lg text-xs font-bold flex items-center justify-center min-w-[40px] disabled:opacity-50"
                  >
                    {isValidating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      "Go"
                    )}
                  </button>
                </div>
                {searchError && (
                  <p className="mt-1.5 text-[10px] font-semibold text-rose-500 dark:text-rose-400 leading-snug animate-pulse">
                    ⚠️ {searchError}
                  </p>
                )}
                <div className="mt-2 text-[10px] text-slate-400 dark:text-indigo-400 leading-snug">
                  Towns format as <strong className="text-sky-500 dark:text-sky-400">Ethiopia, Town</strong> by default. Or use <span className="font-mono text-[9px] bg-slate-100 dark:bg-indigo-950/30 px-1 py-0.5 rounded text-indigo-600 dark:text-sky-300">Germany, Berlin</span>.
                </div>
              </form>
            )}
          </div>

          {/* Quick Add Task Button */}
          <div className="relative">
            <button
              id="header-quick-add-btn"
              onClick={() => setShowQuickAdd(!showQuickAdd)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white text-xs font-bold shadow-sm transition-all duration-200 whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap text-center">Add Task</span>
            </button>

            {showQuickAdd && (
              <form
                onSubmit={handleQuickAddSubmit}
                className="absolute right-0 top-10 z-50 p-4 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-indigo-900 bg-white dark:bg-[#0c152b] shadow-2xl animate-in fade-in slide-in-from-top-1 duration-200"
              >
                <h3 className="text-xs font-bold text-slate-500 dark:text-indigo-400 uppercase tracking-wide mb-2.5">
                  ⚡ Quick Add Scheduler
                </h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    placeholder="What needs doing next?"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-indigo-950/65 bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-505"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-400 dark:text-indigo-300">PRIORITY</span>
                    <div className="flex gap-1.5">
                      {(["Low", "Medium", "High"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setQuickPriority(p)}
                          className={`text-[10px] px-2 py-1 rounded-lg border font-bold transition-all ${
                            quickPriority === p
                              ? p === "High"
                                ? "bg-rose-500/10 border-rose-500 text-rose-500"
                                : p === "Medium"
                                ? "bg-amber-500/10 border-amber-500 text-amber-500"
                                : "bg-sky-500/10 border-sky-500 text-sky-500"
                              : "border-slate-200 dark:border-indigo-900 bg-transparent text-slate-400 dark:text-indigo-300"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-600 text-white rounded-xl text-xs font-bold shadow-md hover:brightness-110 active:scale-[0.98] transition-all"
                  >
                    Schedule Immediately
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Theme Switcher Toggle */}
          <button
            id="theme-switcher-btn"
            onClick={onToggleTheme}
            className="p-2 rounded-xl border border-slate-200/80 dark:border-indigo-550/20 bg-white/40 dark:bg-indigo-950/40 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-indigo-900/40 transition-all active:scale-95 shadow-sm"
            aria-label="Toggle Theme Preference"
          >
            {theme === "dark" ? (
              <Sun className="w-4.5 h-4.5 text-amber-400" />
            ) : (
              <Moon className="w-4.5 h-4.5 text-indigo-500" />
            )}
          </button>
        </div>
      </div>
      
      {/* Small Stats Horizontal Bar */}
      <div className="flex flex-wrap gap-4 mt-4 text-[11px] font-bold text-slate-400 dark:text-teal-300">
        <div className="flex items-center gap-1.5">
          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
          <span>Completed: <span className="text-slate-700 dark:text-emerald-400">{completedTasksCount}/{totalTasksCount} Tasks</span></span>
        </div>
        <div className="text-slate-300 dark:text-sky-950/40">•</div>
        <div>
          Forecast Type: <span className="text-amber-500 dark:text-amber-400 font-mono">{weather.text}</span>
        </div>
      </div>
    </header>
  );
}
