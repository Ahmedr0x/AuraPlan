export interface Alarm {
  id: string;
  title: string;
  time: string; // "HH:MM"
  repeatType: "once" | "daily" | "weekdays" | "weekends" | "custom";
  repeatDays: number[]; // 0 = Sunday, 1 = Monday, etc.
  dateStr?: string; // "YYYY-MM-DD" if repeatType is once and set for a specific date
  enabled: boolean;
  soundType: string;
  volume: number; // 0.0 to 1.0
  snoozedUntil?: string; // ISO String when snoozed
  snoozeCount: number;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: "High" | "Medium" | "Low";
  dueDate: string; // "YYYY-MM-DD"
  category?: string;
  focusTimeLogged: number; // minutes
}

export interface TimeBlock {
  id: string;
  timeSlot: string; // "08:00" etc.
  durationHours: number; // default 1
  title: string;
  description?: string;
  taskId?: string; // optional linked task
}

export interface RecentActivity {
  id: string;
  timestamp: string; // ISO String
  text: string;
  type: "alarm" | "task" | "pomodoro" | "badge";
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // lucide icon name reference
  unlocked: boolean;
  unlockedAt?: string;
  requirementText: string;
}
