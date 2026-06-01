"use client";

import React, { useState } from "react";
import { Calendar, Clock, Plus, Trash2, Tag, ChevronLeft, ChevronRight, Briefcase } from "lucide-react";
import { TimeBlock, Task } from "../lib/types";

interface TimePlannerProps {
  timeBlocks: TimeBlock[];
  onSaveTimeBlocks: (blocks: TimeBlock[]) => void;
  tasks: Task[];
  onAddActivity: (text: string, type: "alarm" | "task" | "pomodoro" | "badge") => void;
}

const HOURS_RANGE = [
  "06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00",
  "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00"
];

const DAYS_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function TimePlanner({
  timeBlocks,
  onSaveTimeBlocks,
  tasks,
  onAddActivity,
}: TimePlannerProps) {
  const [activeTab, setActiveTab] = useState<"daily" | "weekly" | "monthly">("daily");
  
  // Slot builder modals
  const [editingSlot, setEditingSlot] = useState<string | null>(null);
  const [blockTitle, setBlockTitle] = useState("");
  const [blockDesc, setBlockDesc] = useState("");
  const [linkedTaskId, setLinkedTaskId] = useState("");

  const handleBlockSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;

    const exist = timeBlocks.find((b) => b.timeSlot === editingSlot);
    let updated: TimeBlock[];

    if (exist) {
      updated = timeBlocks.map((b) =>
        b.timeSlot === editingSlot
          ? { ...b, title: blockTitle.trim() || "Active Window", description: blockDesc, taskId: linkedTaskId || undefined }
          : b
      );
    } else {
      const newBlock: TimeBlock = {
        id: "block-" + Date.now(),
        timeSlot: editingSlot,
        durationHours: 1,
        title: blockTitle.trim() || "Active Window",
        description: blockDesc,
        taskId: linkedTaskId || undefined,
      };
      updated = [...timeBlocks, newBlock];
    }

    onSaveTimeBlocks(updated);
    onAddActivity(`Blocked time slot: ${editingSlot} for '${blockTitle}'`, "task");
    
    // Reset modal states
    setEditingSlot(null);
    setBlockTitle("");
    setBlockDesc("");
    setLinkedTaskId("");
  };

  const removeBlock = (slot: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = timeBlocks.filter((b) => b.timeSlot !== slot);
    onSaveTimeBlocks(updated);
    onAddActivity(`Cleared blocked event from time slot: ${slot}`, "task");
  };

  const openEditModal = (slot: string) => {
    const exist = timeBlocks.find((b) => b.timeSlot === slot);
    setEditingSlot(slot);
    if (exist) {
      setBlockTitle(exist.title);
      setBlockDesc(exist.description || "");
      setLinkedTaskId(exist.taskId || "");
    } else {
      setBlockTitle("");
      setBlockDesc("");
      setLinkedTaskId("");
    }
  };

  // Pre-calculate weekly mock metrics
  const activeDaysCount = [2, 4, 3, 5, 2, 0, 1]; // Mock count of scheduled items per day of week

  // Dynamic monthly offsets
  const daysInMonth = 30;
  const startOffsetDays = 1; // Start Monday (June 2026 starts on Monday)

  return (
    <div id="time-planner" className="p-5 rounded-2xl border border-slate-200/50 dark:border-indigo-950/60 bg-white/80 dark:bg-[#0c152d]/85 backdrop-blur-xl shadow-xl">
      
      {/* Widget Tab Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-100 dark:border-slate-800/50">
        <div>
          <h2 className="text-sm font-bold tracking-wider text-slate-400 dark:text-slate-300 uppercase">
            Productivity Time Planner
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-teal-350/90 mt-0.5">
            Clocking intervals and structuring daily priorities.
          </p>
        </div>

        {/* View Switch Selectors */}
        <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1.0 rounded-xl max-w-fit">
          {(["daily", "weekly", "monthly"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`text-[10px] uppercase font-bold px-3 py-1.5 rounded-lg transition-all ${
                activeTab === tab
                  ? "bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 shadow-sm"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              {tab === "daily" && "Daily Agenda"}
              {tab === "weekly" && "Weekly"}
              {tab === "monthly" && "Monthly"}
            </button>
          ))}
        </div>
      </div>

      {/* DAILY VIEW (TIME BLOCK SLOTS MODULE) */}
      {activeTab === "daily" && (
        <div className="space-y-3">
          <p className="text-[10px] font-bold text-indigo-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> CLICK ANY HOURLY SLOT TO LOCK AN EVENT
          </p>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {HOURS_RANGE.map((hour) => {
              const matchedBlock = timeBlocks.find((b) => b.timeSlot === hour);
              const linkedTask = matchedBlock && tasks.find((t) => t.id === matchedBlock.taskId);

              return (
                <div
                  key={hour}
                  onClick={() => openEditModal(hour)}
                  className={`p-3 rounded-xl border cursor-pointer hover:border-indigo-400/40 dark:hover:border-indigo-500/30 transition-all flex gap-3 items-start ${
                    matchedBlock
                      ? "bg-gradient-to-r from-sky-500/10 via-indigo-500/5 to-purple-500/10 border-indigo-200/50 dark:from-sky-950/20 dark:via-indigo-950/10 dark:to-purple-950/20 dark:border-indigo-800/50"
                      : "bg-slate-50/20 border-slate-200/40 dark:bg-slate-950/10 dark:border-slate-800/40 opacity-80"
                  }`}
                >
                  <div className="text-xs font-mono font-bold text-slate-400 dark:text-slate-200 pt-0.5">
                    {hour}
                  </div>

                  {matchedBlock ? (
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          {matchedBlock.title}
                        </span>
                        
                        <button
                          id={`clear-block-${hour}`}
                          onClick={(e) => removeBlock(hour, e)}
                          className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Release Block"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {matchedBlock.description && (
                        <p className="text-[10px] text-slate-500 dark:text-slate-300 line-clamp-2 mt-0.5">
                          {matchedBlock.description}
                        </p>
                      )}

                      {linkedTask && (
                        <div className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/25 text-[9px] font-bold">
                          <Briefcase className="w-2.5 h-2.5" /> Link: {linkedTask.title}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 text-[11px] text-slate-400/70 font-bold italic pt-0.5 flex items-center justify-between">
                      <span>No time blocks scheduled</span>
                      <Plus className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEKLY PLANNER VIEW */}
      {activeTab === "weekly" && (
        <div className="space-y-4">
          <div className="grid grid-cols-7 gap-2">
            {DAYS_WEEK.map((day, i) => {
              const count = activeDaysCount[i];
              return (
                <div
                  key={day}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    i === 1 // Mock select Monday highlight
                      ? "bg-gradient-to-tr from-sky-500/20 to-indigo-600/10 border-indigo-400 text-slate-800 dark:text-white"
                      : "bg-slate-50/20 border-slate-250 dark:bg-slate-950/10 dark:border-slate-800/40 text-slate-400"
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase">{day}</p>
                  <div className="text-xl font-mono font-black mt-1 text-slate-800 dark:text-white">
                    {count}
                  </div>
                  <p className="text-[9px] font-bold opacity-75">Blocks</p>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-xl border border-slate-200/40 dark:border-slate-800/40 bg-slate-50/20 dark:bg-slate-950/10">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Weekly Summary
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-200 leading-relaxed font-medium">
              You scheduled <span className="text-indigo-500 font-bold">{timeBlocks.length} core blocks</span> for this work session. Keep spacing intervals and take adequate breaks during weekend intervals to avoid mental burnout rates.
            </p>
          </div>
        </div>
      )}

      {/* MONTHLY CALENDAR GRID */}
      {activeTab === "monthly" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-800 dark:text-white uppercase font-mono tracking-widest">
              📅 June 2026
            </span>
            <div className="flex gap-1.5">
              <button className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800" disabled>
                <ChevronLeft className="w-3.5 h-3.5 text-slate-300" />
              </button>
              <button className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800" disabled>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center font-mono">
            {DAYS_WEEK.map((d) => (
              <span key={d} className="text-[10px] font-semibold text-slate-500 uppercase">
                {d.substring(0, 1)}
              </span>
            ))}

            {/* Empty Offset offsets */}
            {Array.from({ length: startOffsetDays }).map((_, i) => (
              <div key={`empty-${i}`} className="h-7" />
            ))}

            {/* Days of Month */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const isToday = dayNum === 1; // June 1st, 2026 matches initial system date

              return (
                <div
                  key={dayNum}
                  className={`h-8 rounded-lg flex items-center justify-center text-xs relative ${
                    isToday
                      ? "bg-indigo-600 border border-indigo-500 text-white font-black"
                      : "bg-slate-50/10 border border-slate-200/10 dark:border-slate-800/10 text-slate-600 dark:text-slate-200"
                  }`}
                >
                  <span>{dayNum}</span>
                  {/* Mock scheduler dot */}
                  {dayNum % 3 === 0 && (
                    <span className="absolute bottom-1 w-1 h-1 rounded-full bg-sky-400" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EDITING DIALOG MODAL LAYOUT */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-indigo-950 bg-white dark:bg-[#0c152d] shadow-2xl p-5 text-slate-900 dark:text-white space-y-4">
            <h3 className="text-sm font-bold tracking-wider text-slate-400 dark:text-slate-200 uppercase">
              Schedule: Block {editingSlot}
            </h3>

            <form onSubmit={handleBlockSave} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-300 mb-1">EVENT TITLE</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Design Sync, Coffee Break..."
                  value={blockTitle}
                  onChange={(e) => setBlockTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-300 mb-1">DESCRIPTION</label>
                <textarea
                  placeholder="Notes write downs here..."
                  rows={2}
                  value={blockDesc}
                  onChange={(e) => setBlockDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                    maxLength={150}
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 dark:text-slate-300 mb-1">LINK TO EXIST TASK</label>
                <select
                  value={linkedTaskId}
                  onChange={(e) => setLinkedTaskId(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100"
                >
                  <option value="">-- No Direct Task Link --</option>
                  {tasks.filter((t) => !t.completed).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold rounded-xl shadow-md cursor-pointer"
                >
                  Block Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
