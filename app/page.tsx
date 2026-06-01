"use client";

import React, { useState, useEffect } from "react";
import { HelpCircle, BookOpen, AlertCircle, RefreshCw, Smile } from "lucide-react";

// Components
import DashboardHeader from "../components/DashboardHeader";
import AlarmSystem from "../components/AlarmSystem";
import TaskManager from "../components/TaskManager";
import TimePlanner from "../components/TimePlanner";
import FocusModeWidget from "../components/FocusModeWidget";
import BadgesStats from "../components/BadgesStats";

// Constants & Types
import { Alarm, Task, TimeBlock, Badge, RecentActivity } from "../lib/types";
import {
  initialAlarms,
  initialTasks,
  initialTimeBlocks,
  initialBadges,
  initialActivities,
} from "../lib/initial-data";

export default function Home() {
  const [mounted, setMounted] = useState(false);

  // States
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  // Focus indicators
  const [focusMinutes, setFocusMinutes] = useState(0);
  const [streakCount, setStreakCount] = useState(3);

  // Toast notifications state
  const [currentToast, setCurrentToast] = useState<{ text: string; id: number } | null>(null);

  // Show shortcut drawer
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);

  // Initial load
  useEffect(() => {
    Promise.resolve().then(() => {
      setMounted(true);

      // Theme loading
      try {
        const savedTheme = localStorage.getItem("focusflow-theme") as "dark" | "light";
        if (savedTheme) {
          setTheme(savedTheme);
        } else {
          localStorage.setItem("focusflow-theme", "dark");
        }
      } catch (e) {
        console.error("Failed to load theme:", e);
      }

      // Alarms loading
      try {
        const savedAlarms = localStorage.getItem("focusflow-alarms");
        if (savedAlarms) {
          setAlarms(JSON.parse(savedAlarms));
        } else {
          setAlarms(initialAlarms);
          localStorage.setItem("focusflow-alarms", JSON.stringify(initialAlarms));
        }
      } catch (e) {
        console.error("Failed to load alarms:", e);
        setAlarms(initialAlarms);
      }

      // Tasks loading
      try {
        const savedTasks = localStorage.getItem("focusflow-tasks");
        if (savedTasks) {
          setTasks(JSON.parse(savedTasks));
        } else {
          setTasks(initialTasks);
          localStorage.setItem("focusflow-tasks", JSON.stringify(initialTasks));
        }
      } catch (e) {
        console.error("Failed to load tasks:", e);
        setTasks(initialTasks);
      }

      // Time planner blocks loading
      try {
        const savedBlocks = localStorage.getItem("focusflow-timeblocks");
        if (savedBlocks) {
          setTimeBlocks(JSON.parse(savedBlocks));
        } else {
          setTimeBlocks(initialTimeBlocks);
          localStorage.setItem("focusflow-timeblocks", JSON.stringify(initialTimeBlocks));
        }
      } catch (e) {
        console.error("Failed to load timeblocks:", e);
        setTimeBlocks(initialTimeBlocks);
      }

      // Badges loading
      try {
        const savedBadges = localStorage.getItem("focusflow-badges");
        if (savedBadges) {
          setBadges(JSON.parse(savedBadges));
        } else {
          setBadges(initialBadges);
          localStorage.setItem("focusflow-badges", JSON.stringify(initialBadges));
        }
      } catch (e) {
        console.error("Failed to load badges:", e);
        setBadges(initialBadges);
      }

      // Activities loading
      try {
        const savedActivities = localStorage.getItem("focusflow-activities");
        if (savedActivities) {
          setActivities(JSON.parse(savedActivities));
        } else {
          setActivities(initialActivities);
          localStorage.setItem("focusflow-activities", JSON.stringify(initialActivities));
        }
      } catch (e) {
        console.error("Failed to load activities:", e);
        setActivities(initialActivities);
      }

      // Stats loading
      try {
        const savedFocusMinutes = localStorage.getItem("focusflow-focusminutes");
        if (savedFocusMinutes) {
          setFocusMinutes(Number(savedFocusMinutes));
        }
        const savedStreak = localStorage.getItem("focusflow-streak");
        if (savedStreak) {
          setStreakCount(Number(savedStreak));
        }
      } catch (e) {
        console.error("Failed to load stats:", e);
      }
    });
  }, []);

  // Theme effect toggles
  useEffect(() => {
    if (!mounted) return;
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme, mounted]);

  // Handle Global Keyboard Shortcuts
  useEffect(() => {
    if (!mounted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts if focusing an input fields
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT")
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      
      // 't' toggles theme
      if (key === "t") {
        e.preventDefault();
        setTheme((prev) => {
          const next = prev === "dark" ? "light" : "dark";
          localStorage.setItem("focusflow-theme", next);
          triggerToast(`Swapped to ${next} visual theme.`);
          return next;
        });
      }

      // 'c' triggers Quick-add focus
      if (key === "c") {
        e.preventDefault();
        const quickAddBtn = document.getElementById("header-quick-add-btn");
        if (quickAddBtn) {
          quickAddBtn.click();
          triggerToast("Quick-add scheduler form toggled!");
        }
      }

      // 'z' toggles zen focus modal
      if (key === "z") {
        e.preventDefault();
        const zenBtn = document.getElementById("immersive-focus-toggle");
        if (zenBtn) {
          zenBtn.click();
        }
      }

      // 'space' starts/pauses pomodoro
      if (e.code === "Space") {
        e.preventDefault();
        const pBtn = document.getElementById("pomodoro-toggle-btn");
        if (pBtn) {
          pBtn.click();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mounted]);

  // Toast helper
  const triggerToast = (msg: string) => {
    setCurrentToast({ text: msg, id: Date.now() });
  };

  // Toast Auto-cleanup
  useEffect(() => {
    if (currentToast) {
      const timer = setTimeout(() => {
        setCurrentToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [currentToast]);

  // Saving state wrappers
  const handleSaveAlarms = (newAlarms: Alarm[]) => {
    setAlarms(newAlarms);
    localStorage.setItem("focusflow-alarms", JSON.stringify(newAlarms));
  };

  const handleSaveTasks = (newTasks: Task[]) => {
    setTasks(newTasks);
    localStorage.setItem("focusflow-tasks", JSON.stringify(newTasks));
  };

  const handleSaveTimeBlocks = (newBlocks: TimeBlock[]) => {
    setTimeBlocks(newBlocks);
    localStorage.setItem("focusflow-timeblocks", JSON.stringify(newBlocks));
  };

  const handleAddActivity = (text: string, type: "alarm" | "task" | "pomodoro" | "badge") => {
    const newAct: RecentActivity = {
      id: "act-" + Date.now(),
      timestamp: new Date().toISOString(),
      text,
      type,
    };
    const updated = [newAct, ...activities].slice(0, 30); // Max 30 logs preserved
    setActivities(updated);
    localStorage.setItem("focusflow-activities", JSON.stringify(updated));

    // Display inline toast matching activities
    triggerToast(text);
  };

  const handleDeleteActivity = (id: string) => {
    const updated = activities.filter((act) => act.id !== id);
    setActivities(updated);
    localStorage.setItem("focusflow-activities", JSON.stringify(updated));
  };

  const handleClearActivities = () => {
    if (confirm("Are you sure you want to clear all activity tracker logs?")) {
      setActivities([]);
      localStorage.setItem("focusflow-activities", JSON.stringify([]));
    }
  };

  const handleQuickAddTask = (title: string, priority: "High" | "Medium" | "Low") => {
    const newTask: Task = {
      id: "task-" + Date.now(),
      title,
      completed: false,
      priority,
      dueDate: new Date().toISOString().substring(0, 10),
      focusTimeLogged: 0,
    };
    const updated = [newTask, ...tasks];
    handleSaveTasks(updated);
    handleAddActivity(`Created task: '${newTask.title}' (${newTask.priority} priority)`, "task");
  };

  const handleUnlockBadge = (id: string) => {
    const updated = badges.map((b) => {
      if (b.id === id && !b.unlocked) {
        handleAddActivity(`Unlocked Achievement: '${b.name}'!`, "badge");
        return { ...b, unlocked: true, unlockedAt: new Date().toISOString() };
      }
      return b;
    });
    setBadges(updated);
    localStorage.setItem("focusflow-badges", JSON.stringify(updated));
  };

  const handleAddFocusMinutes = (mins: number) => {
    const nextMinutes = focusMinutes + mins;
    setFocusMinutes(nextMinutes);
    localStorage.setItem("focusflow-focusminutes", String(nextMinutes));

    // Increase task streak on completed focus
    const nextStreak = streakCount + 1;
    setStreakCount(nextStreak);
    localStorage.setItem("focusflow-streak", String(nextStreak));

    if (nextMinutes >= 100) {
      handleUnlockBadge("badge-5"); // Streak Champion / Focus expert badge
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
        <span className="text-xs font-mono font-bold tracking-wider uppercase">Loading AuraPlan...</span>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 ${
      theme === "dark" 
        ? "bg-slate-950 text-slate-100 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900/40 via-slate-950 to-slate-950" 
        : "bg-stone-50 text-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-50/20 via-stone-50 to-stone-50"
    } p-4 sm:p-6 lg:p-8 font-sans`}>
      
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Full Header Component */}
        <DashboardHeader
          theme={theme}
          onToggleTheme={() => {
            const next = theme === "dark" ? "light" : "dark";
            setTheme(next);
            localStorage.setItem("focusflow-theme", next);
            triggerToast(`Swapped to ${next} visual theme.`);
          }}
          onQuickAddTask={handleQuickAddTask}
          completedTasksCount={tasks.filter((t) => t.completed).length}
          totalTasksCount={tasks.length}
        />

        {/* Main Bento Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Column Left (Widgets stats & Focus Pomodoro) */}
          <div className="lg:col-span-3 space-y-6">
            <FocusModeWidget
              onAddFocusMinutes={handleAddFocusMinutes}
              onAddActivity={handleAddActivity}
              onUnlockBadge={handleUnlockBadge}
            />

            <BadgesStats
              badges={badges}
              activities={activities}
              focusMinutes={focusMinutes}
              streakCount={streakCount}
              onDeleteActivity={handleDeleteActivity}
              onClearActivities={handleClearActivities}
            />
          </div>

          {/* Column Center (Hour block planning layout) */}
          <div className="lg:col-span-5">
            <TimePlanner
              timeBlocks={timeBlocks}
              onSaveTimeBlocks={handleSaveTimeBlocks}
              tasks={tasks}
              onAddActivity={handleAddActivity}
            />
          </div>

          {/* Column Right (Alarms center + To-Do tasks ledger) */}
          <div className="lg:col-span-4 space-y-6">
            <AlarmSystem
              alarms={alarms}
              onSaveAlarms={handleSaveAlarms}
              onAddActivity={handleAddActivity}
              onUnlockBadge={handleUnlockBadge}
            />

            <TaskManager
              tasks={tasks}
              onSaveTasks={handleSaveTasks}
              onAddActivity={handleAddActivity}
              onUnlockBadge={handleUnlockBadge}
            />
          </div>
        </div>

        {/* Floating shortcut help guide bottom-right */}
        <div className="fixed bottom-4 right-4 z-50">
          <button
            onClick={() => setShowShortcutHelp(!showShortcutHelp)}
            className="p-3 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer border border-slate-700 dark:border-slate-200"
            title="Read Keyboard shortcuts helper"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          {showShortcutHelp && (
            <div className="absolute right-0 bottom-14 z-[999] p-4 w-60 rounded-2xl border border-slate-200 dark:border-indigo-950 bg-white dark:bg-[#0c152d] shadow-2xl space-y-2.5">
              <h4 className="text-xs font-bold text-indigo-600 dark:text-sky-400 uppercase tracking-wide flex items-center gap-1">
                <Smile className="w-4 h-4 text-indigo-500" /> Keyboard Shortcuts
              </h4>
              <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 font-medium">
                <li className="flex justify-between">
                  <span>Start Pomodoro:</span>
                  <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold">Space</span>
                </li>
                <li className="flex justify-between">
                  <span>Zen Portal Overlay:</span>
                  <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold">Z</span>
                </li>
                <li className="flex justify-between">
                  <span>Add Quick Task:</span>
                  <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold">C</span>
                </li>
                <li className="flex justify-between">
                  <span>Swap Theme Preset:</span>
                  <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold">T</span>
                </li>
              </ul>
              <div className="pt-2 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 leading-snug">
                Press any of these triggers anywhere on the dashboard to control widgets instantly!
              </div>
            </div>
          )}
        </div>

        {/* Global Toast notifications Overlay bottom-left */}
        {currentToast && (
          <div className="fixed bottom-4 left-4 z-[1000] p-3.5 rounded-xl border border-sky-400/20 bg-slate-900/90 dark:bg-slate-950/90 text-white backdrop-blur-md shadow-2xl flex items-center gap-2 max-w-sm animate-in slide-in-from-bottom-6 duration-300">
            <AlertCircle className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold">{currentToast.text}</span>
          </div>
        )}

      </div>
    </div>
  );
}
