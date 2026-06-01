"use client";

import React from "react";
import { Award, Flame, Zap, ShieldCheck, Clock, AwardIcon, Compass, Sunrise, Volume2, Dribbble, Bell, MessageSquareQuote, Trash2 } from "lucide-react";
import { Badge, RecentActivity } from "../lib/types";

interface BadgesStatsProps {
  badges: Badge[];
  activities: RecentActivity[];
  focusMinutes: number;
  streakCount: number;
  onDeleteActivity?: (id: string) => void;
  onClearActivities?: () => void;
}

export default function BadgesStats({
  badges,
  activities,
  focusMinutes,
  streakCount,
  onDeleteActivity,
  onClearActivities,
}: BadgesStatsProps) {
  // Aggregate stats computations
  const totalBadgesUnlocked = badges.filter((b) => b.unlocked).length;

  // Compute mock focus aggregate rating (Focus Score)
  const focusScore = Math.min(100, Math.round((focusMinutes / 60) * 10 + streakCount * 5 + totalBadgesUnlocked * 8));

  const renderBadgeIcon = (iconName: string, unlocked: boolean) => {
    const iconColor = unlocked
      ? "text-amber-500 dark:text-amber-400 fill-amber-500/10"
      : "text-slate-350 dark:text-slate-600";

    switch (iconName) {
      case "Sunrise":
        return <Sunrise className={`w-5 h-5 ${iconColor}`} />;
      case "Flame":
        return <Flame className={`w-5 h-5 ${iconColor}`} />;
      case "ShieldAlert":
        return <ShieldCheck className={`w-5 h-5 ${iconColor}`} />;
      case "Volume2":
        return <Volume2 className={`w-5 h-5 ${iconColor}`} />;
      case "Dribbble":
        return <Compass className={`w-5 h-5 ${iconColor}`} />;
      default:
        return <Award className={`w-5 h-5 ${iconColor}`} />;
    }
  };

  return (
    <div id="stats-panel" className="space-y-6">
      
      {/* Productivity Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Streak counter */}
        <div className="p-4 rounded-xl border border-slate-200/50 dark:border-indigo-950/60 bg-white/70 dark:bg-[#0c152d]/85 text-slate-800 dark:text-white backdrop-blur-md shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Flame className="w-4.5 h-4.5 text-orange-500 animate-pulse fill-orange-500/10" />
            <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400 dark:text-slate-300">
              Work Streak
            </span>
          </div>
          <div className="text-2xl font-mono font-black text-slate-800 dark:text-white">
            {streakCount} {streakCount === 1 ? "day" : "days"}
          </div>
          <p className="text-[10px] text-slate-500 dark:text-teal-350/90 mt-1 font-medium">
            Persisted daily completion
          </p>
        </div>

        {/* Focus Score rating aggregator */}
        <div className="p-4 rounded-xl border border-slate-200/50 dark:border-indigo-950/60 bg-white/70 dark:bg-[#0c152d]/85 text-slate-800 dark:text-white backdrop-blur-md shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4.5 h-4.5 text-amber-500 fill-amber-500/10" />
            <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400 dark:text-slate-300">
              Focus Rating
            </span>
          </div>
          <div className="text-2xl font-mono font-black text-slate-800 dark:text-white">
            {focusScore}/100
          </div>
          <p className="text-[10px] text-slate-500 dark:text-teal-350/90 mt-1 font-medium">
            Focus & efficiency score
          </p>
        </div>
      </div>

      {/* Unlocked badges card grid */}
      <div className="p-5 rounded-2xl border border-slate-200/50 dark:border-indigo-950/60 bg-white/80 dark:bg-[#0c152d]/85 backdrop-blur-xl shadow-xl">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/40">
          <div>
            <h2 className="text-sm font-bold tracking-wider text-slate-400 dark:text-slate-300 uppercase">
              Unlocked Badges
            </h2>
            <p className="text-[11px] font-mono text-indigo-500 font-bold mt-0.5">
              Achievements: {totalBadgesUnlocked}/{badges.length}
            </p>
          </div>
          <Award className="w-5 h-5 text-indigo-500" />
        </div>

        {/* Horizontal scroll grid of achievement badges */}
        <div className="grid grid-cols-5 gap-2 pb-1.5 overflow-visible">
          {badges.map((b, idx) => (
            <div
              key={b.id}
              className={`p-2.5 rounded-xl border flex flex-col items-center justify-center text-center max-w-[80px] cursor-help group relative transition-all ${
                b.unlocked
                  ? "bg-gradient-to-tr from-amber-50/20 to-amber-100/10 border-amber-500/20 dark:from-amber-950/20 dark:to-amber-500/5 dark:border-amber-500/20"
                  : "bg-slate-50/10 border-slate-200/40 dark:bg-[#0c152d]/10 dark:border-indigo-950/40 opacity-40 hover:opacity-100"
              }`}
            >
              <div className="mb-1">{renderBadgeIcon(b.icon, b.unlocked)}</div>
              <span className="text-[8px] font-bold text-slate-600 dark:text-teal-300 uppercase tracking-widest line-clamp-1 max-w-[65px]">
                {b.name.split(" ")[0]}
              </span>

              {/* Float tooltip on hover */}
              <div className={`absolute bottom-11 scale-0 group-hover:scale-100 z-[99] p-2.5 w-44 rounded-xl border border-slate-200 dark:border-indigo-950 bg-white dark:bg-[#091024] text-[10px] text-slate-700 dark:text-teal-200 shadow-2xl transition-all font-medium text-left ${
                idx < 2 ? "left-0 origin-bottom-left" : idx === 2 ? "left-1/2 -translate-x-1/2 origin-bottom" : "right-0 origin-bottom-right"
              }`}>
                <p className="font-bold text-indigo-500 mb-0.5">{b.name}</p>
                <p>{b.description}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1.5 font-mono">
                  Criteria: {b.requirementText}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity Live Feed Vertical Timeline */}
      <div className="p-5 rounded-2xl border border-slate-200/50 dark:border-indigo-950/60 bg-white/80 dark:bg-[#0c152d]/85 backdrop-blur-xl shadow-xl">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/40">
          <h2 className="text-sm font-bold tracking-wider text-slate-400 dark:text-slate-300 uppercase">
            Activity Tracker
          </h2>
          {onClearActivities && activities.length > 0 && (
            <button
              onClick={onClearActivities}
              className="text-[10px] font-bold text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 px-2 py-1 rounded transition-colors"
            >
              Clear All
            </button>
          )}
        </div>

        <div className="space-y-3.5 max-h-[310px] overflow-y-auto pr-1">
          {activities.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400 font-medium font-mono">
              No recent logged activities.
            </div>
          ) : (
            activities.map((act) => (
              <div key={act.id} className="flex gap-3 text-xs items-start group justify-between">
                <div className="flex gap-3 min-w-0 flex-1 items-start">
                  {/* Timeline Dots */}
                  <div className="relative flex flex-col items-center mt-1 shrink-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-950 ${
                        act.type === "alarm"
                          ? "bg-rose-500"
                          : act.type === "badge"
                          ? "bg-amber-400"
                          : act.type === "pomodoro"
                          ? "bg-sky-500"
                          : "bg-indigo-500"
                      }`}
                    />
                    <span className="w-0.5 h-10 bg-slate-200/55 dark:bg-slate-800/50 absolute top-2.5 animate-pulse" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-teal-200 leading-tight break-words">
                      {act.text}
                    </p>
                    
                    <span className="text-[9px] text-slate-400 dark:text-teal-400 font-bold tracking-wide mt-1 block font-mono">
                      {new Date(act.timestamp).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </span>
                  </div>
                </div>

                {onDeleteActivity && (
                  <button
                    type="button"
                    onClick={() => onDeleteActivity(act.id)}
                    className="p-1 rounded-md text-slate-350 hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all shrink-0 ml-1"
                    title="Delete activity log entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
