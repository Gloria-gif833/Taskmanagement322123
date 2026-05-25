import { Task, Priority } from '../types';
import { calculateTaskWeight } from '../utils/taskUtils';

// Reference date is 2026-05-25 for mock deadlines
export const INITIAL_MOCK_TASKS: Task[] = [
  {
    id: 'mock-1',
    title: '撰写核心发布会宣讲大纲与演讲稿',
    deadline: '2026-05-25', // Today! Red warning
    priority: 'P0' as Priority,
    status: 'active' as 'active' | 'completed',
    subSteps: [
      { id: 'sub-1-1', title: '收集本季度研发以及运营核心量化指标', completed: true },
      { id: 'sub-1-2', title: '提炼三个能够打动用户与媒体的痛点场景', completed: false },
      { id: 'sub-1-3', title: '撰写 15 分钟极速发布会演练排练逐字稿', completed: false },
    ],
    createdAt: Date.now() - 3600000 * 5, // 5 hours ago
    weight: 0,
  },
  {
    id: 'mock-2',
    title: '预备周末技术沙龙冷餐及场地档期落实',
    deadline: '2026-05-26', // Tomorrow! Orange warning
    priority: 'P1' as Priority,
    status: 'active' as 'active' | 'completed',
    subSteps: [
      { id: 'sub-2-1', title: '筛选两家高评价轻奢西式冷餐供应商询价', completed: true },
      { id: 'sub-2-2', title: '考察园区多功能发布厅排档期与灯光音响', completed: true },
      { id: 'sub-2-3', title: '联系设计组产出暖场主背景墙与座位易拉宝', completed: false },
    ],
    createdAt: Date.now() - 3600000 * 24, // 1 day ago
    weight: 0,
  },
  {
    id: 'mock-3',
    title: '核算五月份云服务器资源账单与降本提案',
    deadline: '2026-05-28', // Yellow warning (3 days)
    priority: 'P2' as Priority,
    status: 'active' as 'active' | 'completed',
    subSteps: [
      { id: 'sub-3-1', title: '导出账单分类汇总GPU与算力带宽等高昂支出', completed: true },
      { id: 'sub-3-2', title: '拟定闲置云硬盘和数据库快照一键清理清单', completed: false },
    ],
    createdAt: Date.now() - 3600000 * 48,
    weight: 0,
  },
  {
    id: 'mock-4',
    title: '日常：回复GitHub社区issue与代码PR合并审核',
    priority: 'P3' as Priority, // Everyday task
    status: 'active' as 'active' | 'completed',
    subSteps: [],
    createdAt: Date.now() - 3600000 * 72,
    weight: 0,
    taskType: 'recurring' as 'single' | 'recurring',
    recurrenceInterval: 'daily' as 'daily' | 'weekly' | 'monthly' | 'yearly',
    recurrenceTime: '15:00',
    eventTime: '16:00',
    reminderTime: '15:00',
    recurrenceCompletedCount: 3,
  },
  {
    id: 'mock-5',
    title: '已归档：审核下季度产品路线Roadmap宣讲稿',
    deadline: '2026-05-24', // Completed
    priority: 'P1' as Priority,
    status: 'completed' as 'active' | 'completed',
    subSteps: [
      { id: 'sub-5-1', title: '整理各业务线核心功能交付排期表', completed: true },
      { id: 'sub-5-2', title: '与敏捷教练确认开发负荷上限', completed: true }
    ],
    createdAt: Date.now() - 3600000 * 120,
    completedAt: Date.now() - 3600000 * 4,
    weight: 0,
  }
].map(task => {
  task.weight = calculateTaskWeight(task);
  return task;
});
