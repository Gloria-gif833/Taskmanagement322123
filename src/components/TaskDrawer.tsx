import React, { useState, useEffect, useRef } from 'react';
import { X, Sparkles, CheckSquare, Square, Trash, Calendar, AlertCircle, Printer } from 'lucide-react';
import { Task, Priority, SubStep } from '../types';
import { AiService } from '../services/aiService';
import { printSingleTask } from '../utils/printUtils';

interface TaskDrawerProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateTask: (updated: Task) => void;
  onPrintTask?: (task: Task) => void;
}

export default function TaskDrawer({
  task,
  isOpen,
  onClose,
  onUpdateTask,
  onPrintTask
}: TaskDrawerProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('P1');
  const [deadline, setDeadline] = useState('');
  const [newStepText, setNewStepText] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [description, setDescription] = useState('');
  const [isEditingDescription, setIsEditingDescription] = useState(false);

  // States for Task Type properties
  const [taskType, setTaskType] = useState<'single' | 'recurring'>('single');
  const [startDate, setStartDate] = useState('');
  const [recurrenceInterval, setRecurrenceInterval] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const [recurrenceTime, setRecurrenceTime] = useState('09:00');
  const [eventTime, setEventTime] = useState('16:00');
  const [reminderTime, setReminderTime] = useState('15:00');
  
  const drawerRef = useRef<HTMLDivElement>(null);

  // Sync state whenever task changes
  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setPriority(task.priority);
      setDeadline(task.deadline || '');
      setTaskType(task.taskType || 'single');
      setStartDate(task.startDate || '');
      setRecurrenceInterval(task.recurrenceInterval || 'daily');
      setRecurrenceTime(task.recurrenceTime || '09:00');
      setEventTime(task.eventTime || '16:00');
      setReminderTime(task.reminderTime || '15:00');
      setDescription(task.description || '');
    }
  }, [task]);

  // Click outside to close drawer
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        isOpen && 
        drawerRef.current && 
        !drawerRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest('#settings-overlay') // avoid closing drawer when clicking settings
      ) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen || !task) return null;

  // Real-time task attribute changes dispatcher
  const dispatchUpdate = (changes: Partial<Task>) => {
    const updated: Task = {
      ...task,
      ...changes
    };
    onUpdateTask(updated);
  };

  // 1. Title editable triggers
  const handleTitleBlur = () => {
    setIsEditingTitle(false);
    if (title.trim() && title.trim() !== task.title) {
      dispatchUpdate({ title: title.trim() });
    } else {
      setTitle(task.title); // reset
    }
  };

  const handleDescriptionBlur = () => {
    setIsEditingDescription(false);
    if (description !== (task.description || '')) {
      dispatchUpdate({ description: description.trim() || undefined });
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleBlur();
    }
  };

  // 2. Sub-steps action
  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepText.trim()) return;

    const newSubStep: SubStep = {
      id: `step-${Date.now()}-${Math.random()}`,
      title: newStepText.trim(),
      completed: false
    };

    const nextSteps = [...task.subSteps, newSubStep];
    setNewStepText('');
    dispatchUpdate({ subSteps: nextSteps });
  };

  const handleToggleStep = (stepId: string) => {
    const nextSteps = task.subSteps.map(step => {
      if (step.id === stepId) {
        return { ...step, completed: !step.completed };
      }
      return step;
    });

    // Check if everything is 100% completed!
    // As in User Core Path requirement #5:
    // "最后一个步骤勾选完成后，任务进度达到百分之百，卡片自动移入已完成列表。"
    const allDone = nextSteps.length > 0 && nextSteps.every(s => s.completed);
    const nextStatus = allDone ? 'completed' : task.status;
    
    dispatchUpdate({ 
      subSteps: nextSteps,
      status: nextStatus as 'active' | 'completed',
      completedAt: allDone ? Date.now() : undefined
    });
  };

  const handleDeleteStep = (stepId: string) => {
    const nextSteps = task.subSteps.filter(step => step.id !== stepId);
    dispatchUpdate({ subSteps: nextSteps });
  };

  // Trigger Smart AI Decomposition (Mock or Real depends on Settings key saved)
  const handleAiDecompose = async () => {
    if (isAiLoading) return;
    setIsAiLoading(true);
    
    try {
      const apiKey = localStorage.getItem('user_gemini_key') || undefined;
      const suggestions = await AiService.decomposeTask(task.title, apiKey);
      if (suggestions && suggestions.length > 0) {
        // Append or replace? Let's append to existing subtasks so we don't erase user work!
        const nextSteps = [...task.subSteps, ...suggestions];
        dispatchUpdate({ subSteps: nextSteps });
      }
    } catch (err) {
      console.error('AI step generation issue:', err);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Metrics details
  const totalStepsCount = task.subSteps.length;
  const completedStepsCount = task.subSteps.filter(s => s.completed).length;
  const progressPercent = totalStepsCount > 0 ? Math.round((completedStepsCount / totalStepsCount) * 100) : 0;

  return (
    <>
      {/* Dark overlay backdrop */}
      <div className="fixed inset-0 bg-neutral-900/20 backdrop-blur-xs z-30 transition-all duration-150" />

      {/* Slide Drawer Content container */}
      <div
        ref={drawerRef}
        className="fixed inset-y-0 right-0 w-full sm:max-w-md bg-white border-l border-neutral-100 shadow-2xl z-40 flex flex-col transition-all duration-200 transform translate-x-0"
        id="detail-drawer-panel"
      >
        {/* Header toolbar */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-neutral-100 bg-neutral-50/50 shrink-0">
          <div className="flex items-center space-x-2 text-neutral-500 font-medium text-xs">
            <span>任务详情与微划分</span>
          </div>
          <div className="flex items-center space-x-2.5">
            <button
              onClick={() => {
                if (task) {
                  if (onPrintTask) {
                    onPrintTask(task);
                  } else {
                    printSingleTask(task);
                  }
                }
              }}
              className="text-neutral-500 hover:text-neutral-850 transition duration-105 text-xs font-bold flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 rounded-xl bg-white cursor-pointer hover:bg-neutral-50 shadow-3xs"
              title="导出此条任务为 PDF 文档"
              id="drawer-export-pdf-btn"
            >
              <Printer className="w-3.5 h-3.5 text-neutral-500" />
              <span>导出 PDF</span>
            </button>
            <button
              onClick={onClose}
              className="text-neutral-400 hover:text-neutral-600 transition-colors cursor-pointer p-1 rounded-lg hover:bg-neutral-100"
              id="drawer-close-btn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Form parameters */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Section 1: Title Input (Double-click or single tap to modify) */}
          <div className="space-y-1">
            <span className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider block">任务名称 (可点击文字直接编辑)</span>
            {isEditingTitle ? (
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleTitleBlur}
                onKeyDown={handleTitleKeyDown}
                autoFocus
                className="w-full text-base font-semibold text-neutral-800 border-b-2 border-neutral-800 focus:outline-hidden py-1"
                id="drawer-editable-title-input"
              />
            ) : (
              <h2
                onClick={() => setIsEditingTitle(true)}
                className="text-base font-semibold text-neutral-800 hover:bg-neutral-50 p-1.5 -ml-1.5 rounded-lg cursor-text duration-100 transition-colors"
                id="drawer-title-display"
                title="单击进行快速编辑"
              >
                {title || <span className="text-neutral-300">无标题，点击填写</span>}
              </h2>
            )}
          </div>

          {/* Section 1.5: Task supplementary details description */}
          <div className="space-y-1.5 font-sans" id="drawer-description-block">
            <span className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider block">
              任务描述与补充详情 ✨
            </span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={handleDescriptionBlur}
              placeholder="点此键入具体的细节步骤、背景信息、核心解决思路或者是提醒备注..."
              rows={3}
              className="w-full px-3.5 py-2.5 bg-neutral-50 hover:bg-neutral-100/50 focus:bg-white text-xs font-medium text-neutral-700 placeholder-neutral-450 border border-neutral-200 focus:border-neutral-500 rounded-xl outline-hidden focus:ring-4 focus:ring-neutral-100 transition-all duration-100 resize-y min-h-[60px]"
              id="drawer-editable-description-textarea"
            />
          </div>

          <hr className="border-neutral-100" />

          {/* Section 2: Core Task parameters modifier */}
          <div className="space-y-4 shadow-3xs p-3.5 bg-neutral-50/50 rounded-2xl border border-neutral-100" id="drawer-attributes-editor">
            <h3 className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">类别与属性修改器</h3>
            
            {/* Task Type Switch Selector */}
            <div className="space-y-1">
              <label className="text-xs text-neutral-500 font-bold block">任务分类类型</label>
              <select
                value={taskType}
                onChange={(e) => {
                  const val = e.target.value as 'single' | 'recurring';
                  setTaskType(val);
                  dispatchUpdate({ taskType: val });
                }}
                className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 text-neutral-800 font-bold rounded-lg focus:outline-hidden cursor-pointer"
                id="drawer-task-type-select"
              >
                <option value="single">📅 阶段性单次任务</option>
                <option value="recurring">🔁 周期性重复任务</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Priority level drop selector */}
              <div className="space-y-1">
                <label className="text-xs text-neutral-500 block">设为优先级</label>
                <select
                  value={priority}
                  onChange={(e) => {
                    const nextVal = e.target.value as Priority;
                    setPriority(nextVal);
                    dispatchUpdate({ priority: nextVal });
                  }}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 text-neutral-750 font-medium rounded-lg focus:outline-hidden cursor-pointer focus:border-neutral-400"
                  id="drawer-priority-select"
                >
                  <option value="P0">P0 紧急避险</option>
                  <option value="P1">P1 重要部署</option>
                  <option value="P2">P2 次要待办</option>
                  <option value="P3">P3 日常琐事</option>
                </select>
              </div>

              {/* Conditional parameters based on Task Type */}
              {taskType === 'single' ? (
                <div className="space-y-1">
                  <label className="text-xs text-neutral-500 block">截止日期</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setDeadline(nextDate);
                      dispatchUpdate({ deadline: nextDate || undefined });
                    }}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 text-neutral-700 font-medium rounded-lg focus:outline-hidden cursor-pointer"
                    id="drawer-deadline-select"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs text-neutral-500 font-bold text-emerald-850 block">1. 具体任务时间 ⏰</label>
                  <input
                    type="time"
                    value={eventTime}
                    onChange={(e) => {
                      const nextTime = e.target.value;
                      setEventTime(nextTime);
                      dispatchUpdate({ eventTime: nextTime });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-neutral-200 text-neutral-800 font-mono font-bold rounded-lg focus:outline-hidden cursor-pointer"
                    id="drawer-event-time"
                  />
                </div>
              )}
            </div>

            {/* Task type specifics further row additions */}
            <div className="pt-0.5">
              {taskType === 'single' ? (
                <div className="space-y-1">
                  <label className="text-[10px] text-neutral-400 uppercase font-bold tracking-wider block">设定开始时间 (可选)</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setStartDate(nextDate);
                      dispatchUpdate({ startDate: nextDate || undefined });
                    }}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 text-neutral-700 font-medium rounded-lg focus:outline-hidden cursor-pointer"
                    id="drawer-start-date-select"
                  />
                  <div className="text-[10px] text-neutral-400 mt-1">
                    📌 提醒逻辑：仅在起止日期等关键节点推送通知
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <span className="text-[10px] text-neutral-400 uppercase font-bold tracking-wider block">重复频次周期</span>
                      <select
                        value={recurrenceInterval}
                        onChange={(e) => {
                          const nextInterval = e.target.value as any;
                          setRecurrenceInterval(nextInterval);
                          dispatchUpdate({ recurrenceInterval: nextInterval });
                        }}
                        className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 text-neutral-800 font-bold rounded-lg focus:outline-hidden cursor-pointer"
                        id="drawer-interval-select"
                      >
                        <option value="daily">🔄 每日重复打卡</option>
                        <option value="weekly">📅 每周循环</option>
                        <option value="monthly">📆 每月定期</option>
                        <option value="yearly">🗓️ 年度周期重复</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">2. 提前提醒时间 🔔</span>
                      <input
                        type="time"
                        value={reminderTime}
                        onChange={(e) => {
                          const nextTime = e.target.value;
                          setReminderTime(nextTime);
                          dispatchUpdate({ reminderTime: nextTime, recurrenceTime: nextTime });
                        }}
                        className="w-full px-2.5 py-2 text-xs bg-white border border-emerald-100 text-emerald-800 font-mono font-bold rounded-lg focus:outline-hidden cursor-pointer"
                        id="drawer-reminder-time"
                      />
                    </div>
                  </div>
                  <div className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <span>🔁</span> 周期节点自动循环触发提醒，打卡计入历史。
                  </div>
                </div>
              )}
            </div>
          </div>

          <hr className="border-neutral-100" />

          {/* Section 3: Substeps list and progress breakdown bar */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">步骤拆解与进度</h3>
              <span className="text-xs font-mono font-bold text-neutral-700 bg-neutral-50 px-2 py-0.5 rounded-sm border border-neutral-100">
                {completedStepsCount}/{totalStepsCount} ({progressPercent}%)
              </span>
            </div>

            {/* Subtask real-time progress bar layout */}
            <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
              <div
                className="bg-neutral-800 h-full transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
                id="drawer-progress-fill-bar"
              />
            </div>

            {/* Smart dynamic tips for empty checklists */}
            {totalStepsCount === 0 && (
              <div className="text-center py-6 bg-neutral-50 rounded-xl border border-dashed border-neutral-200 space-y-3">
                <AlertCircle className="w-5 h-5 text-neutral-300 mx-auto" />
                <p className="text-xs text-neutral-400 max-w-xs mx-auto px-4 leading-medium">
                  该任务目前还没有拆解细节步骤。快使用 AI 或者手动拆解成更容易实现的下一步微动作吧！
                </p>
              </div>
            )}

            {/* Substeps dynamic checkbox items list view */}
            {totalStepsCount > 0 && (
              <div className="space-y-2" id="drawer-substeps-scroller">
                {task.subSteps.map((step) => {
                  return (
                    <div
                      key={step.id}
                      className="flex items-center justify-between p-3 bg-neutral-50 hover:bg-neutral-100/60 rounded-xl border border-neutral-100 duration-100 group select-none"
                    >
                      <button
                        onClick={() => handleToggleStep(step.id)}
                        className="flex items-center space-x-3.5 focus:outline-hidden text-left flex-1 min-w-0"
                        id={`step-check-btn-${step.id}`}
                      >
                        {step.completed ? (
                          <CheckSquare className="w-4 h-4 text-neutral-800 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-neutral-300 group-hover:text-neutral-500 shrink-0" />
                        )}
                        <span className={`text-xs text-neutral-700 font-medium leading-normal ${
                          step.completed ? 'line-through text-neutral-400 font-normal' : ''
                        }`}>
                          {step.title}
                        </span>
                      </button>

                      <button
                        onClick={() => handleDeleteStep(step.id)}
                        className="text-neutral-300 hover:text-rose-500 p-0.5 rounded-md duration-75 transition"
                        title="删除该子步骤"
                        id={`step-delete-btn-${step.id}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Input box bottom panel (Add manual or spark dynamic AI ones) */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50 space-y-2.5 shrink-0">
          <form onSubmit={handleAddStep} className="flex space-x-2" id="add-step-tiny-form">
            <input
              type="text"
              required
              value={newStepText}
              onChange={(e) => setNewStepText(e.target.value)}
              placeholder="拆解下一步微动作..."
              className="flex-1 w-full px-3.5 py-2.5 bg-white text-neutral-800 border border-neutral-200 rounded-xl text-xs placeholder-neutral-400 focus:outline-hidden focus:border-neutral-400"
              id="subtask-inline-input"
            />
            <button
              type="submit"
              className="px-3 bg-neutral-800 hover:bg-neutral-900 duration-100 text-white rounded-xl text-xs font-semibold"
              id="subtask-inline-add-btn"
            >
              添加
            </button>
          </form>

          {/* Sparkles AI Auto Decomposer launcher */}
          <button
            onClick={handleAiDecompose}
            disabled={isAiLoading}
            className="w-full py-2.5 cursor-pointer bg-neutral-850 hover:bg-neutral-900 active:scale-99 disabled:bg-neutral-400 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all duration-150 animate-pulse-subtle shadow-xs"
            id="smart-ai-decomp-btn"
            title="利用 AI 智能模型将当前任务一键细化拆分为合理子步骤"
          >
            {isAiLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span>{isAiLoading ? 'AI 正在智能规划步骤...' : 'AI 一键智能拆解任务步骤'}</span>
          </button>
        </div>
      </div>
    </>
  );
}
