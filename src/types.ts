export type Priority = 'P0' | 'P1' | 'P2' | 'P3';

export interface SubStep {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  deadline?: string; // Format: YYYY-MM-DD
  priority: Priority;
  status: 'active' | 'completed';
  subSteps: SubStep[];
  createdAt: number;
  completedAt?: number;
  weight: number; // Computed score
  
  // New task type classification fields
  taskType?: 'single' | 'recurring'; // 'single' matches 阶段性单次任务, 'recurring' matches 周期性重复任务
  startDate?: string; // For 阶段性单次任务, indicating start of period (YYYY-MM-DD)
  recurrenceInterval?: 'daily' | 'weekly' | 'monthly' | 'yearly'; // For 周期性重复任务 period rule
  recurrenceTime?: string; // For 周期性重复任务 execution daily alert time (e.g. "09:00")
  eventTime?: string; // For 周期性重复任务: 具体任务执行时间 (e.g. "16:00")
  reminderTime?: string; // For 周期性重复任务: 提前提醒时间 (e.g. "15:00")
  recurrenceCompletedCount?: number; // Repetitive check-in counts
  description?: string; // Additional task details / notes
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  enabled: boolean;
  tableName: string;
}

export interface AiConfig {
  apiKey: string;
  enabled: boolean;
  model: string;
  temperature?: number;
}
