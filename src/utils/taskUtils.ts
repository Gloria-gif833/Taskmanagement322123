import { Task, Priority } from '../types';

/**
 * Calculates the number of days left until the deadline.
 */
export function getDaysLeft(deadlineStr?: string): number | undefined {
  if (!deadlineStr) return undefined;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const deadline = new Date(deadlineStr);
  deadline.setHours(0, 0, 0, 0);
  
  const diffTime = deadline.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Determines the warning color based on the number of days remaining.
 * 1. 最左侧：一条垂直颜色预警条（根据距离截止日期的天数，自动显示红、橙、黄、蓝四种颜色）
 * - 红: 截止日期小于等于今天 (<= 0天)
 * - 橙: 明天截止 (1天)
 * - 黄: 2-3天内截止 (2-3天)
 * - 蓝: 4天及以上截止，或无截止日期
 */
export function getAlertColorClass(deadlineStr?: string): {
  border: string;
  bg: string;
  text: string;
  badge: string;
} {
  if (!deadlineStr) {
    return {
      border: 'bg-blue-500',
      bg: 'bg-blue-50/50',
      text: 'text-blue-600',
      badge: 'bg-blue-100 text-blue-800 border-blue-200'
    };
  }

  const daysLeft = getDaysLeft(deadlineStr);
  if (daysLeft === undefined) {
    return {
      border: 'bg-blue-500',
      bg: 'bg-blue-50/50',
      text: 'text-blue-600',
      badge: 'bg-blue-100 text-blue-800 border-blue-200'
    };
  }

  if (daysLeft <= 0) {
    return {
      border: 'bg-rose-500',
      bg: 'bg-rose-50/50',
      text: 'text-rose-600',
      badge: 'bg-rose-100 text-rose-800 border-rose-200'
    };
  } else if (daysLeft === 1) {
    return {
      border: 'bg-amber-500 border-amber-500',
      bg: 'bg-amber-50/50',
      text: 'text-amber-600',
      badge: 'bg-amber-100 text-amber-800 border-amber-200'
    };
  } else if (daysLeft <= 3) {
    return {
      border: 'bg-yellow-500',
      bg: 'bg-yellow-50/50',
      text: 'text-yellow-600',
      badge: 'bg-yellow-100 text-yellow-800 border-yellow-200'
    };
  } else {
    return {
      border: 'bg-emerald-500',
      bg: 'bg-emerald-50/50',
      text: 'text-emerald-600',
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-200'
    };
  }
}

/**
 * Computes weight of a task based on priority and deadline urgency for automatic sorting.
 * Higher weight goes to the top of the list.
 */
export function calculateTaskWeight(task: {
  priority: Priority;
  deadline?: string;
  subSteps: Array<{ completed: boolean }>;
}): number {
  let score = 0;

  // 1. Priority Base weights:
  // Base weights are spaced wide enough (e.g. 1000000) so that other factors (like deadlines adding up to ~25000 max)
  // never bubble an item to a higher priority tier. This strictly satisfies the P0->P1->P2->P3 natural sorting hierarchy.
  const priorityWeights: Record<Priority, number> = {
    P0: 1000000,
    P1: 100000,
    P2: 10000,
    P3: 1000
  };
  score += priorityWeights[task.priority] || 0;

  // 2. Deadline Urgency weight:
  // The closer the deadline, the higher the urgency score.
  if (task.deadline) {
    const daysLeft = getDaysLeft(task.deadline);
    if (daysLeft !== undefined) {
      if (daysLeft <= 0) {
        // Overdue or due today is critical
        score += 20000 + Math.abs(daysLeft) * 100; // Overdue items sorted by extreme urgency
      } else if (daysLeft === 1) {
        score += 15000;
      } else if (daysLeft === 2) {
        score += 10000;
      } else if (daysLeft === 3) {
        score += 7000;
      } else if (daysLeft <= 7) {
        score += 4000 - daysLeft * 300;
      } else {
        score += Math.max(0, 1000 - daysLeft * 50);
      }
    }
  } else {
    // No deadline has lowercase weights
    score += 100;
  }

  // 3. Completeness urgency boost:
  // If the task status is extremely close to completion (e.g., 80%), boost it slightly to encourage finish
  const totalSubSteps = task.subSteps.length;
  if (totalSubSteps > 0) {
    const completed = task.subSteps.filter(s => s.completed).length;
    const progress = completed / totalSubSteps;
    if (progress > 0 && progress < 1) {
      score += Math.round(progress * 800); // Up to 800 points for high-progress active tasks
    }
  }

  return score;
}
