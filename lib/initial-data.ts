import { Alarm, Task, TimeBlock, Badge, RecentActivity } from "./types";

export const initialAlarms: Alarm[] = [
  {
    id: "alarm-1",
    title: "Morning Golden Hour",
    time: "07:00",
    repeatType: "daily",
    repeatDays: [1, 2, 3, 4, 5],
    enabled: true,
    soundType: "Morning Birds",
    volume: 0.7,
    snoozeCount: 0,
  },
  {
    id: "alarm-2",
    title: "Deep Focus Windup",
    time: "09:30",
    repeatType: "weekdays",
    repeatDays: [1, 2, 3, 4, 5],
    enabled: true,
    soundType: "Soft Piano",
    volume: 0.6,
    snoozeCount: 0,
  },
  {
    id: "alarm-3",
    title: "Weekend Reset Ambient",
    time: "10:30",
    repeatType: "weekends",
    repeatDays: [0, 6],
    enabled: false,
    soundType: "Ocean Waves",
    volume: 0.5,
    snoozeCount: 0,
  }
];

export const initialTasks: Task[] = [
  {
    id: "task-1",
    title: "Implement procedural audio synthesis alarm deck",
    completed: true,
    priority: "High",
    dueDate: "2026-06-01",
    category: "Development",
    focusTimeLogged: 50,
  },
  {
    id: "task-2",
    title: "Design glassmorphic responsive SaaS dashboard layouts",
    completed: false,
    priority: "High",
    dueDate: "2026-06-01",
    category: "Design",
    focusTimeLogged: 30,
  },
  {
    id: "task-3",
    title: "Refactor multi-view drag scheduler and timeline planner",
    completed: false,
    priority: "Medium",
    dueDate: "2026-06-02",
    category: "Development",
    focusTimeLogged: 0,
  },
  {
    id: "task-4",
    title: "Log daily breathing exercises & light workouts",
    completed: true,
    priority: "Low",
    dueDate: "2026-06-01",
    category: "Wellness",
    focusTimeLogged: 15,
  }
];

export const initialTimeBlocks: TimeBlock[] = [
  {
    id: "block-1",
    timeSlot: "08:00",
    durationHours: 1,
    title: "Sipping Coffee & Morning Birds Prep",
    description: "Write down 3 focal highlights for the workspace.",
    taskId: "task-4"
  },
  {
    id: "block-2",
    timeSlot: "09:30",
    durationHours: 2,
    title: "Interactive Synthesis Coding",
    description: "Develop the React integration with procedural Web Audio node links.",
    taskId: "task-1"
  },
  {
    id: "block-3",
    timeSlot: "12:00",
    durationHours: 1,
    title: "Healthy Lunch Break & Walk",
    description: "Refresh and step away from computing interfaces.",
  },
  {
    id: "block-4",
    timeSlot: "14:00",
    durationHours: 2,
    title: "Dashboard Alignment & Styling Review",
    description: "Double-check micro-interactions & shadows.",
    taskId: "task-2"
  },
  {
    id: "block-5",
    timeSlot: "17:00",
    durationHours: 1,
    title: "FocusFlow Sync & Status Wrap",
    description: "Audit completed logs and schedule for tomorrow.",
  }
];

export const initialBadges: Badge[] = [
  {
    id: "badge-1",
    name: "Early Rising Master",
    description: "Successfully wake up with alarms enabled before 08:00 AM.",
    icon: "Sunrise",
    unlocked: true,
    unlockedAt: "2026-06-01T07:05:00.000Z",
    requirementText: "Enable at least one early morning alarm."
  },
  {
    id: "badge-2",
    name: "Focus Catalyst",
    description: "Complete 1 full Pomodoro focus interval with zero interruption.",
    icon: "Flame",
    unlocked: true,
    unlockedAt: "2026-06-01T09:15:00.000Z",
    requirementText: "Complete a Pomodoro target."
  },
  {
    id: "badge-3",
    name: "Flow Master",
    description: "Complete 5 high-priority tasks successfully in a single week.",
    icon: "ShieldAlert",
    unlocked: false,
    requirementText: "Complete 5 tasks."
  },
  {
    id: "badge-4",
    name: "Audiophile Creator",
    description: "Listen to previews of all 10 dynamic alarm sounds inside FocusFlow.",
    icon: "Volume2",
    unlocked: false,
    requirementText: "Preview all 10 sound designs."
  },
  {
    id: "badge-5",
    name: "Streak Champion",
    description: "Complete daily planner targets on time for 3 consecutive days.",
    icon: "Dribbble",
    unlocked: false,
    requirementText: "Obtain a 3-day scheduling block completion."
  }
];

export const initialActivities: RecentActivity[] = [
  {
    id: "act-1",
    timestamp: "2026-06-01T07:00:15Z",
    text: "Morning Golden Hour alarm went off (Music: Morning Birds).",
    type: "alarm"
  },
  {
    id: "act-2",
    timestamp: "2026-06-01T07:15:30Z",
    text: "Unlocked achievement: 'Early Rising Master'",
    type: "badge"
  },
  {
    id: "act-3",
    timestamp: "2026-06-01T08:20:00Z",
    text: "Completed high-priority task: 'Implement procedural audio synthesis alarm deck'",
    type: "task"
  },
  {
    id: "act-4",
    timestamp: "2026-06-01T09:00:00Z",
    text: "Successfully completed focus Pomodoro: (25 mins)",
    type: "pomodoro"
  }
];
