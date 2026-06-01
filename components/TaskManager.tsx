"use client";

import React, { useState } from "react";
import { CheckSquare, Square, Trash2, Edit2, Plus, Search, HelpCircle, CheckCircle2, ChevronDown, ListTodo } from "lucide-react";
import { Task } from "../lib/types";

interface TaskManagerProps {
  tasks: Task[];
  onSaveTasks: (tasks: Task[]) => void;
  onAddActivity: (text: string, type: "alarm" | "task" | "pomodoro" | "badge") => void;
  onUnlockBadge: (badgeId: string) => void;
}

export default function TaskManager({
  tasks,
  onSaveTasks,
  onAddActivity,
  onUnlockBadge,
}: TaskManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("Medium");
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().substring(0, 10));
  const [category, setCategory] = useState("Development");

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"All" | Task["priority"]>("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Completed">("All");

  // Form submission
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newTask: Task = {
      id: "task-" + Date.now(),
      title: title.trim(),
      completed: false,
      priority,
      dueDate,
      category,
      focusTimeLogged: 0,
    };

    const updated = [newTask, ...tasks];
    onSaveTasks(updated);
    onAddActivity(`Created task: '${newTask.title}' (${newTask.priority} priority)`, "task");

    // Clear and hide form
    setTitle("");
    setPriority("Medium");
    setShowAddForm(false);

    // Track task creation badges
    if (updated.filter((t) => t.completed).length >= 10) {
      onUnlockBadge("badge-3"); // Task Slayer
    }
  };

  const toggleTaskCompleted = (id: string) => {
    const updated = tasks.map((t) => {
      if (t.id === id) {
        const nextState = !t.completed;
        if (nextState) {
          onAddActivity(`Completed task: '${t.title}'`, "task");
        }
        return { ...t, completed: nextState };
      }
      return t;
    });
    onSaveTasks(updated);

    // Dynamic badge evaluations
    const completedCount = updated.filter((t) => t.completed).length;
    if (completedCount >= 5) {
      // Unlock Flow Master / Task Slayer
      onUnlockBadge("badge-3");
    }
  };

  const deleteTask = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    const updated = tasks.filter((t) => t.id !== id);
    onSaveTasks(updated);
    if (target) {
      onAddActivity(`Deleted task: '${target.title}'`, "task");
    }
  };

  // Perform client-side Search and Filtering
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (task.category || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = priorityFilter === "All" || task.priority === priorityFilter;
    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Active" && !task.completed) ||
      (statusFilter === "Completed" && task.completed);

    return matchesSearch && matchesPriority && matchesStatus;
  });

  // Calculate percentage ratios
  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div id="task-manager" className="p-5 rounded-2xl border border-slate-200/50 dark:border-indigo-950/60 bg-white/80 dark:bg-[#0c152d]/85 backdrop-blur-xl shadow-xl">
      
      {/* Header Stat Ring */}
      <div className="flex items-center gap-4 mb-5 pb-3 border-b border-slate-100 dark:border-slate-800/50">
        
        {/* SVG Circular Progress Loader */}
        <div className="relative w-14 h-14 flex items-center justify-center">
          <svg className="absolute w-full h-full transform -rotate-90">
            <circle
              cx="28"
              cy="28"
              r="22"
              className="stroke-slate-150 dark:stroke-slate-800"
              strokeWidth="4"
              fill="transparent"
            />
            <circle
              cx="28"
              cy="28"
              r="22"
              className="stroke-sky-500 transition-all duration-500"
              strokeWidth="4"
              fill="transparent"
              strokeDasharray={2 * Math.PI * 22}
              strokeDashoffset={2 * Math.PI * 22 * (1 - percentage / 100)}
            />
          </svg>
          <span className="text-[11px] font-mono font-bold text-slate-800 dark:text-slate-100">
            {percentage}%
          </span>
        </div>

        <div className="flex-1">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold tracking-wider text-slate-400 dark:text-slate-300 uppercase">
              Unified Tasks Manager
            </h2>
            <button
              id="show-add-task-form"
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-300 text-[11px] font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Task</span>
            </button>
          </div>
          
          <p className="text-[11px] text-slate-500 dark:text-teal-350/90 mt-0.5 font-medium">
            You completed {completedCount} of {totalCount} outstanding items.
          </p>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddTask} className="mb-5 p-4 rounded-xl border border-dashed border-sky-200 dark:border-sky-800 bg-sky-50/10 dark:bg-sky-950/10 space-y-3">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">TASK HEADLINE</label>
            <input
              type="text"
              required
              placeholder="What task needs planning?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">DUE DATE</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100"
              />
            </div>
            
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">CATEGORY</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2 py-2 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-850 dark:text-slate-100"
              >
                <option value="Development">Development</option>
                <option value="Design">Design</option>
                <option value="Personal">Personal</option>
                <option value="Wellness">Wellness</option>
                <option value="Research">Research</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-bold text-slate-400">PRIORITY DECK:</span>
            <div className="flex gap-2">
              {(["Low", "Medium", "High"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`text-[10px] px-2.5 py-1 rounded-lg border font-bold transition-all ${
                    priority === p
                      ? p === "High"
                        ? "bg-rose-500/10 border-rose-500 text-rose-500"
                        : p === "Medium"
                        ? "bg-amber-500/10 border-amber-500 text-amber-500"
                        : "bg-sky-500/10 border-sky-500 text-sky-500"
                      : "border-slate-200 dark:border-slate-800 bg-transparent text-slate-400"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-bold rounded-xl text-xs hover:brightness-110 shadow-sm transition-all"
          >
            Schedule Item
          </button>
        </form>
      )}

      {/* Advanced Filter Deck */}
      <div className="space-y-2.5 mb-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search items by keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-8.5 pr-3 py-2 rounded-xl border border-slate-200/60 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-950/20 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </div>

        {/* Filters and sorting Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 flex-wrap">
          {/* Priority filter buttons */}
          {(["All", "High", "Medium", "Low"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p)}
              className={`text-[10px] px-2.5 py-1.5 rounded-lg border font-bold transition-all ${
                priorityFilter === p
                  ? "bg-slate-900 border-slate-900 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900"
                  : "border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/40"
              }`}
            >
              {p} Priority
            </button>
          ))}
          
          <div className="h-4 border-r border-slate-200 dark:border-slate-800 mx-1" />

          {/* Completion Status Filters */}
          {(["All", "Active", "Completed"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`text-[10px] px-2.5 py-1.5 rounded-lg border font-bold transition-all ${
                statusFilter === status
                  ? "bg-indigo-650 border-indigo-650 text-white dark:bg-indigo-500 dark:border-indigo-500"
                  : "border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/40"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Task List Grid */}
      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 font-medium">
            No focus items match select filters.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 group ${
                task.completed
                  ? "bg-emerald-50/15 border-emerald-500/10 dark:bg-emerald-950/10 dark:border-emerald-500/20 opacity-70"
                  : "bg-white/40 border-slate-200/60 dark:bg-slate-950/20 dark:border-slate-800/60 hover:border-slate-350 dark:hover:border-slate-700"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {/* Checkbox */}
                <button
                  id={`toggle-task-${task.id}`}
                  onClick={() => toggleTaskCompleted(task.id)}
                  className="p-1 text-slate-400 hover:text-indigo-500 transition-colors"
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500" />
                  ) : (
                    <Square className="w-4.5 h-4.5" />
                  )}
                </button>

                <div className="min-w-0">
                  <span
                    className={`text-xs font-semibold block truncate ${
                      task.completed ? "line-through text-slate-400 dark:text-teal-400/60" : "text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    {task.title}
                  </span>
                  
                  <div className="flex gap-2 items-center mt-1">
                    <span className="text-[9px] font-bold px-1 py-0.2 rounded-full border bg-slate-100/30 dark:bg-[#071638] text-slate-400 dark:text-teal-300 border-slate-200/55 dark:border-teal-900/40 font-mono">
                      {task.category || "General"}
                    </span>
                    <span className="text-[9px] text-slate-400/80 dark:text-teal-400/80 font-bold font-mono">
                      📅 {task.dueDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Priority Labels + Delete Right */}
              <div className="flex items-center gap-2">
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                    task.priority === "High"
                      ? "bg-rose-500/10 border border-rose-500/30 text-rose-500"
                      : task.priority === "Medium"
                      ? "bg-amber-500/10 border border-amber-500/30 text-amber-500"
                      : "bg-sky-500/10 border border-sky-500/30 text-sky-500"
                  }`}
                >
                  {task.priority}
                </span>

                <button
                  id={`delete-task-${task.id}`}
                  onClick={() => deleteTask(task.id)}
                  className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                  title="Remove task from ledger"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
