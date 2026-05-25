import React, { useState } from 'react';
import { Trash2, Calendar, AlertTriangle, CheckCircle, Clock, GripVertical } from 'lucide-react';
import { Task } from '../types';
import { getAlertColorClass, getDaysLeft } from '../utils/taskUtils';

interface TaskCardProps {
  task: Task;
  onSelectTask: (task: Task) => void;
  onToggleComplete: (taskId: string) => void;
  onDeleteRequest: (taskId: string) => void;
  
  // Drag and drop interface properties
  index?: number;
  onDragStart?: (e: React.DragEvent, index: number) => void;
  onDragOver?: (e: React.DragEvent, index: number) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent, index: number) => void;
  isDragging?: boolean;
  isDragOver?: boolean;
}

export default function TaskCard({
  task,
  onSelectTask,
  onToggleComplete,
  onDeleteRequest,
  index,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDragEnd,
  onDrop,
  isDragging,
  isDragOver
}: TaskCardProps & { key?: any }) {
  const [isDeletingLocal, setIsDeletingLocal] = useState(false);

  const colors = getAlertColorClass(task.deadline);
  const daysLeft = getDaysLeft(task.deadline);

  // Subtask progress calculation
  const totalSteps = task.subSteps.length;
  const completedSteps = task.subSteps.filter(s => s.completed).length;
  const progressPercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  // Render the deadline countdown subtitle text
  const renderCountdown = () => {
    if (!task.deadline) {
      return <span className="text-neutral-400">日常待办任务</span>;
    }

    if (daysLeft === undefined) {
      return <span className="text-neutral-400">截止于: {task.deadline}</span>;
    }

    if (daysLeft < 0) {
      return (
        <span className="text-rose-600 font-medium inline-flex items-center space-x-1">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>已超期 {-daysLeft} 天</span>
        </span>
      );
    } else if (daysLeft === 0) {
      return (
        <span className="text-rose-600 font-semibold inline-flex items-center space-x-1 animate-pulse">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>今天截止 🚨</span>
        </span>
      );
    } else if (daysLeft === 1) {
      return (
        <span className="text-amber-600 font-medium inline-flex items-center space-x-1">
          <span>明天截止 (仅剩 1 天)</span>
        </span>
      );
    } else {
      return (
        <span className="text-neutral-500">
          截止日期: {task.deadline} (倒计时 <strong className="font-semibold text-neutral-700">{daysLeft}</strong> 天)
        </span>
      );
    }
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // If user clicked deletion or checkbox, do not open detail drawer
    onSelectTask(task);
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering open card drawer
    onToggleComplete(task.id);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering open card drawer
    onDeleteRequest(task.id);
  };

  // Color indicators according to task priority (P0-P3)
  const priorityRibbonColors: Record<string, string> = {
    P0: 'bg-rose-500',
    P1: 'bg-amber-500',
    P2: 'bg-yellow-400',
    P3: 'bg-neutral-300',
  };

  const priorityLabels: Record<string, { label: string; class: string }> = {
    P0: { label: 'P0 紧急', class: 'bg-rose-100 text-rose-700 border-rose-200' },
    P1: { label: 'P1 重要', class: 'bg-amber-100 text-amber-700 border-amber-200' },
    P2: { label: 'P2 次要', class: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
    P3: { label: 'P3 日常', class: 'bg-neutral-100 text-neutral-600 border-neutral-200 font-normal' },
  };

  const dragClasses = isDragging
    ? 'opacity-30 border-dashed border-neutral-300 scale-[0.97] bg-neutral-50'
    : isDragOver
    ? 'border-t-violet-600 bg-violet-50/40 translate-y-1 shadow-inner border-t-2 border-x border-b border-x-violet-100 border-b-violet-100'
    : 'border-neutral-100/90 hover:border-neutral-200';

  return (
    <div
      onClick={handleCardClick}
      draggable={task.status === 'active'}
      onDragStart={(e) => onDragStart?.(e, index ?? 0)}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver?.(e, index ?? 0);
      }}
      onDragLeave={onDragLeave}
      onDragEnd={onDragEnd}
      onDrop={(e) => onDrop?.(e, index ?? 0)}
      className={`bg-white rounded-xl border shadow-xs hover:shadow-md transition-all duration-200 relative overflow-hidden flex items-stretch select-none group cursor-pointer mb-3 ${dragClasses}`}
      id={`task-card-${task.id}`}
    >
      {/* 1. 最左侧：一条垂直颜色预警条 */}
      <div 
        className={`w-1.5 shrink-0 ${priorityRibbonColors[task.priority] || 'bg-neutral-300'}`} 
        id={`task-alert-strip-${task.id}`}
        title="任务优先级标识条"
      />

      {/* Subtle Drag Handle: Grip dots on hover, active only for non-completed list items */}
      {task.status === 'active' && (
        <div className="pl-1.5 flex items-center justify-center text-neutral-300 group-hover:text-neutral-400/80 transition-colors cursor-grab" title="拖拽重新对任务进行自定义优先级排序">
          <GripVertical className="w-3.5 h-3.5 shrink-0" />
        </div>
      )}

      {/* Main card body area */}
      <div className="flex-1 p-4 flex items-center justify-between gap-3 min-w-0">
        <div className="flex items-center space-x-3.5 min-w-0 flex-1">
          {/* 2. 中左侧：打卡复选框 */}
          <button
            onClick={handleCheckboxClick}
            className="focus:outline-hidden shrink-0 cursor-pointer text-neutral-400 hover:text-neutral-700 transition-colors p-0.5 rounded-full"
            id={`task-checkbox-${task.id}`}
            title={task.status === 'completed' ? "标记为未完成" : "直接打卡完成该任务"}
          >
            {task.status === 'completed' ? (
              <div className="w-[20px] h-[20px] rounded-full bg-green-100 text-green-600 flex items-center justify-center border border-green-200">
                <CheckCircle className="w-4 h-4 text-green-600 font-bold" />
              </div>
            ) : (
              <div className="w-[19px] h-[19px] rounded-full border-2 border-neutral-300 hover:border-neutral-500 duration-100" />
            )}
          </button>

          {/* 3. 中间部：主任务标题与 deadline */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h4 
                className={`text-sm font-semibold tracking-tight leading-snug text-neutral-800 ${
                  task.status === 'completed' ? 'line-through text-neutral-400' : ''
                }`}
                id={`task-title-text-${task.id}`}
              >
                {task.title}
              </h4>
              {/* Priority pill */}
              <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-sm border max-w-fit leading-none ${priorityLabels[task.priority]?.class || ''}`}>
                {priorityLabels[task.priority]?.label}
              </span>
            </div>

            {/* If task has a description, show a small clean snippet line */}
            {task.description && (
              <p className="text-[11px] text-neutral-500 hover:text-neutral-700 leading-normal line-clamp-1 truncate max-w-md mt-0.5" title={task.description}>
                📝 {task.description}
              </p>
            )}
            
            {/* Sub-text containing deadline & countdown days with rich type metadata */}
            <div className="space-y-1.5 mt-1.5 text-left" id={`task-metadata-wrap-${task.id}`}>
              {/* Row 1: Task character category labels */}
              <div className="flex flex-wrap items-center gap-1.5">
                {task.taskType === 'recurring' ? (
                  <span className="inline-flex flex-wrap items-center gap-1.5 text-[9px] bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 px-2 py-1 rounded-md leading-none">
                    <span className="flex items-center gap-1">🔁 <span>
                      {task.recurrenceInterval === 'daily' && '每日打卡'}
                      {task.recurrenceInterval === 'weekly' && '每周循环'}
                      {task.recurrenceInterval === 'monthly' && '每月定期'}
                      {task.recurrenceInterval === 'yearly' && '年度重复'}
                    </span></span>
                    {task.eventTime && (
                      <span className="text-neutral-700 font-mono font-bold border-l pl-1.5 border-emerald-200/60">
                        ⏰ 任务时间 {task.eventTime}
                      </span>
                    )}
                    {task.reminderTime && (
                      <span className="text-emerald-600 font-mono font-bold border-l pl-1.5 border-emerald-200/60 flex items-center gap-0.5" title="设定的播报提醒时间">
                        🔔 提醒 {task.reminderTime}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1.5 text-[9px] bg-sky-50 text-sky-700 font-bold border border-sky-100 px-2 py-0.5 rounded-md leading-none">
                    <span>📅</span>
                    <span>阶段单次</span>
                  </span>
                )}

                {/* Show start-date to end-date span for single tasks */}
                {task.taskType === 'single' && task.startDate && (
                  <span className="text-[10px] text-neutral-400 font-medium">
                    自 {task.startDate} 开始
                  </span>
                )}

                {/* Recurring task cumulative checks history */}
                {task.taskType === 'recurring' && (task.recurrenceCompletedCount || 0) > 0 && (
                  <span className="inline-flex items-center text-[10px] text-emerald-700 font-extrabold bg-neutral-100/50 border border-neutral-200 px-1.5 py-0.5 rounded-sm">
                    🎯 已打卡 {task.recurrenceCompletedCount} 次
                  </span>
                )}
              </div>

              {/* Row 2: Clock countdown dates */}
              <div className="text-[11px] leading-none text-neutral-400" id={`task-deadline-span-${task.id}`}>
                {renderCountdown()}
              </div>
            </div>
          </div>
        </div>

        {/* Right tools and progress container */}
        <div className="flex items-center space-x-2.5 shrink-0">
          {/* Quick next cycle check-in launcher for repeating tasks */}
          {task.status === 'completed' && task.taskType === 'recurring' && (
            <button
              onClick={handleCheckboxClick}
              className="text-[10px] bg-emerald-600 border border-emerald-500 hover:bg-emerald-700 text-white font-extrabold px-2 py-1 rounded-lg duration-100 shrink-0 inline-flex items-center space-x-1 cursor-pointer active:scale-95"
              id={`task-card-next-cycle-btn-${task.id}`}
              title="一键重置子任务并重新复执该任务（历史累计次数仍会增加）"
              style={{ contentVisibility: 'auto' }}
            >
              <span>♻️ 下一轮打卡</span>
            </button>
          )}

          {/* 4. 中右侧：子任务进度 */}
          {totalSteps > 0 && (
            <div className="text-right hidden sm:block font-mono" id={`task-progress-box-${task.id}`}>
              <div className="text-[10px] text-neutral-500 font-medium">
                {completedSteps}/{totalSteps} 步
              </div>
              <div className="text-xs font-bold text-neutral-700 leading-none">
                {progressPercent}%
              </div>
            </div>
          )}

          {/* 5. 最右侧：垃圾桶图标 */}
          <button
            onClick={handleDeleteClick}
            className="text-neutral-300 hover:text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg transition-colors cursor-pointer"
            id={`task-delete-btn-${task.id}`}
            title="删除这个任务"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
