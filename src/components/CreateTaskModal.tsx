import React, { useState } from 'react';
import { X, Calendar, Flame, Sparkles, CheckSquare, Plus, AlertCircle } from 'lucide-react';
import { Priority, SubStep } from '../types';
import { AiService } from '../services/aiService';

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTask: (
    title: string,
    priority: Priority,
    deadline?: string,
    subSteps?: SubStep[],
    taskType?: 'single' | 'recurring',
    startDate?: string,
    recurrenceInterval?: 'daily' | 'weekly' | 'monthly' | 'yearly',
    recurrenceTime?: string,
    eventTime?: string,
    reminderTime?: string,
    description?: string
  ) => void;
}

export default function CreateTaskModal({
  isOpen,
  onClose,
  onAddTask
}: CreateTaskModalProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('P1');
  const [deadline, setDeadline] = useState('');
  const [substeps, setSubsteps] = useState<SubStep[]>([]);
  const [newStepText, setNewStepText] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  // New states for Single vs Recurring tasks
  const [taskType, setTaskType] = useState<'single' | 'recurring'>('single');
  const [startDate, setStartDate] = useState('');
  const [recurrenceInterval, setRecurrenceInterval] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const [recurrenceTime, setRecurrenceTime] = useState('09:00');
  const [eventTime, setEventTime] = useState('16:00');
  const [reminderTime, setReminderTime] = useState('15:00');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  // Reset all state variables
  const handleReset = () => {
    setTitle('');
    setPriority('P1');
    setDeadline('');
    setSubsteps([]);
    setNewStepText('');
    setIsAiLoading(false);
    setTaskType('single');
    setStartDate('');
    setRecurrenceInterval('daily');
    setRecurrenceTime('09:00');
    setEventTime('16:00');
    setReminderTime('15:00');
    setDescription('');
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddTask(
      title.trim(),
      priority,
      deadline || undefined,
      substeps,
      taskType,
      startDate || undefined,
      taskType === 'recurring' ? recurrenceInterval : undefined,
      taskType === 'recurring' ? recurrenceTime : undefined,
      taskType === 'recurring' ? eventTime : undefined,
      taskType === 'recurring' ? reminderTime : undefined,
      description.trim() || undefined
    );
    handleClose();
  };

  // Add a subtask/sub-step manually
  const handleAddSubstep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepText.trim()) return;

    const newSubStep: SubStep = {
      id: `step-${Date.now()}-${Math.random()}`,
      title: newStepText.trim(),
      completed: false
    };

    setSubsteps(prev => [...prev, newSubStep]);
    setNewStepText('');
  };

  // Delete a subtask/sub-step from the pending list
  const handleDeleteSubstep = (stepId: string) => {
    setSubsteps(prev => prev.filter(s => s.id !== stepId));
  };

  // Trigger real-time smart AI task split-up during creation phase!
  const handleAiDecompose = async () => {
    if (!title.trim()) return;
    if (isAiLoading) return;
    setIsAiLoading(true);

    try {
      const apiKey = localStorage.getItem('user_gemini_key') || undefined;
      const suggestions = await AiService.decomposeTask(title.trim(), apiKey);
      if (suggestions && suggestions.length > 0) {
        setSubsteps(prev => [...prev, ...suggestions]);
      }
    } catch (err) {
      console.error('Creator AI decomposition error:', err);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Styling maps for priority levels in selection row
  const priorityDetails: Record<Priority, { label: string; activeClass: string; idleClass: string }> = {
    P0: {
      label: 'P0 紧急避险',
      activeClass: 'bg-rose-650 border-rose-600 text-white shadow-xs font-semibold ring-2 ring-rose-300',
      idleClass: 'hover:bg-rose-50 border-neutral-100 text-rose-700 bg-rose-50/20 hover:border-rose-300'
    },
    P1: {
      label: 'P1 重要部署',
      activeClass: 'bg-amber-500 border-amber-500 text-white shadow-xs font-semibold ring-2 ring-amber-300',
      idleClass: 'hover:bg-amber-50 border-neutral-100 text-amber-700 bg-amber-50/20 hover:border-amber-300'
    },
    P2: {
      label: 'P2 次要待办',
      activeClass: 'bg-yellow-500 border-yellow-500 text-white shadow-xs font-semibold ring-2 ring-yellow-300',
      idleClass: 'hover:bg-yellow-50/40 border-neutral-100 text-yellow-800 bg-yellow-5/20 hover:border-yellow-250'
    },
    P3: {
      label: 'P3 日常琐事',
      activeClass: 'bg-neutral-800 border-neutral-800 text-white shadow-xs font-semibold ring-2 ring-neutral-400',
      idleClass: 'hover:bg-neutral-100/50 border-neutral-10s text-neutral-600 bg-neutral-50/40 hover:border-neutral-300'
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto"
      id="create-task-modal-overlay"
    >
      <div 
        className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-neutral-100 my-8 flex flex-col max-h-[90vh] overflow-hidden"
        id="create-task-modal-card"
      >
        {/* Header bar */}
        <div className="px-6 py-4.5 border-b border-neutral-100 flex items-center justify-between shrink-0 bg-neutral-50/55">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-neutral-900 text-white rounded-lg flex items-center justify-center">
              <Plus className="w-3.5 h-3.5" />
            </span>
            <span className="text-sm font-bold text-neutral-900 tracking-tight">
              新建任务待办
            </span>
          </div>
          <button
            onClick={handleClose}
            className="text-neutral-400 hover:text-neutral-600 p-1 rounded-lg hover:bg-neutral-100 cursor-pointer transition-colors"
            id="close-create-modal-btn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable contents form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Section 1: Task title text */}
          <div className="space-y-1.5 font-sans">
            <label className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
              任务名称
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="请输入您需要专注搞定的事项目标..."
              className="w-full px-4 py-3 bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-sm font-medium text-neutral-800 border border-neutral-200 focus:border-neutral-900 rounded-xl outline-hidden focus:ring-4 focus:ring-neutral-100 transition-all duration-150 shadow-inner"
              id="create-task-name-input"
            />
          </div>

          {/* Section 1.5: Task description/detail note */}
          <div className="space-y-1.5 font-sans">
            <div className="flex items-center justify-between">
              <label className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
                任务描述与详情 📝
              </label>
              <span className="text-[9px] text-neutral-400 font-bold font-mono">
                选填 / OPTIONAL
              </span>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="请输入此待办的具体明细、步骤补充或关键参考备注..."
              rows={2}
              className="w-full px-4 py-2.5 bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-xs font-medium text-neutral-800 border border-neutral-200 focus:border-neutral-900 rounded-xl outline-hidden focus:ring-4 focus:ring-neutral-100 transition-all duration-150 resize-y min-h-[50px] shadow-inner"
              id="create-task-description-input"
            />
          </div>

          {/* Section 2: Task Type Switcher */}
          <div className="space-y-2">
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
              任务类型划分（分类核心属性）
            </span>
            <div className="grid grid-cols-2 gap-2 bg-neutral-100/60 p-1.5 rounded-2xl" id="task-type-selector">
              <button
                type="button"
                onClick={() => setTaskType('single')}
                className={`py-2 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
                  taskType === 'single'
                    ? 'bg-neutral-900 text-white shadow-md'
                    : 'text-neutral-500 hover:text-neutral-800 hover:bg-neutral-200/40'
                }`}
                id="type-single-btn"
              >
                📅 阶段性单次任务
              </button>
              <button
                type="button"
                onClick={() => setTaskType('recurring')}
                className={`py-2 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
                  taskType === 'recurring'
                    ? 'bg-neutral-900 text-white shadow-md'
                    : 'text-neutral-500 hover:text-neutral-800 hover:bg-neutral-200/40'
                }`}
                id="type-recurring-btn"
              >
                🔁 周期性重复任务
              </button>
            </div>
          </div>

          {/* Section 3: Priority & Type-specific details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
            {/* Column 1: Priority selection is universal */}
            <div className="space-y-2">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
                设置优先级
              </span>
              <div className="grid grid-cols-2 gap-2" id="create-priority-grid">
                {(['P0', 'P1', 'P2', 'P3'] as Priority[]).map((level) => {
                  const info = priorityDetails[level];
                  const isSelected = priority === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setPriority(level)}
                      className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer border text-center transition-all ${
                        isSelected ? info.activeClass : info.idleClass
                      }`}
                      id={`create-priority-choice-${level}`}
                    >
                      {info.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Column 2: Date/Recurrence setting depends on the chosen type */}
            <div className="space-y-3">
              {taskType === 'single' ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
                      开始日期 (起止周期)
                    </span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-xs text-neutral-700 border border-neutral-200 focus:border-neutral-900 rounded-xl focus:outline-hidden cursor-pointer shadow-inner"
                      id="create-task-start-picker"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
                      截止日期 (至期终结)
                    </span>
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-xs text-neutral-700 border border-neutral-200 focus:border-neutral-900 rounded-xl focus:outline-hidden cursor-pointer shadow-inner"
                      id="create-task-deadline-picker"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
                      绑定重复周期 (频次)
                    </span>
                    <select
                      value={recurrenceInterval}
                      onChange={(e) => setRecurrenceInterval(e.target.value as any)}
                      className="w-full px-3.5 py-2 text-xs bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-xs text-neutral-700 border border-neutral-200 focus:border-neutral-900 rounded-xl focus:outline-hidden cursor-pointer font-bold"
                      id="create-task-recurrence-interval"
                    >
                      <option value="daily">🔄 按日重复 (每日打卡)</option>
                      <option value="weekly">📅 按周重复 (每周循环)</option>
                      <option value="monthly">📆 按月重复 (每月定点)</option>
                      <option value="yearly">🗓️ 按年重复 (年度周期)</option>
                    </select>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
                        具体任务时间 ⏰
                      </span>
                      <input
                        type="time"
                        value={eventTime}
                        onChange={(e) => setEventTime(e.target.value)}
                        className="w-full px-3 py-2 bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white text-xs text-neutral-700 border border-neutral-200 focus:border-neutral-900 rounded-xl focus:outline-hidden cursor-pointer shadow-inner font-mono font-bold text-center"
                        id="create-task-event-time"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
                        提醒时点 🔔
                      </span>
                      <input
                        type="time"
                        value={reminderTime}
                        onChange={(e) => setReminderTime(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-xs text-emerald-700 border border-emerald-100 focus:border-emerald-500 rounded-xl focus:outline-hidden cursor-pointer shadow-inner font-mono font-bold text-center"
                        id="create-task-reminder-time"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Explanation badge about notification logic */}
          <div className="pt-1">
            {taskType === 'single' ? (
              <div className="bg-blue-50/50 border border-blue-100/50 p-3 rounded-xl text-[11px] text-neutral-500 leading-normal flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-neutral-800">阶段性单次任务属性：</span>
                  项目攻坚/近期考期等单次闭环。提醒仅在开始及截止时间触发，无多余循环骚扰。
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50/50 border border-emerald-100/50 p-3 rounded-xl text-[11px] text-neutral-500 leading-normal flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-neutral-800">周期性循环任务属性：</span>
                  日常打卡、课程复盘等长期项。可单独设立<span className="text-neutral-900 font-bold">【具体任务时间】</span>（如 16:00 上课）与<span className="text-emerald-700 font-bold">【提前提醒时间】</span>（如 15:00 提前响铃），满足人性化备忘需求。
                </div>
              </div>
            )}
          </div>

          <hr className="border-neutral-100" />

          {/* Section 3: Substeps micro-action breakdown manager */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">
                微计划分解 (已添加待办环节: {substeps.length} 项)
              </span>
              {title.trim().length > 0 && (
                <button
                  type="button"
                  onClick={handleAiDecompose}
                  disabled={isAiLoading || !title.trim()}
                  className="text-[10px] text-neutral-500 hover:text-amber-600 bg-amber-50 hover:bg-amber-100/80 px-2.5 py-1.5 font-bold rounded-lg transition-all duration-150 inline-flex items-center space-x-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border border-amber-200/50"
                  id="create-ai-spark-btn"
                  title="根据当前填写的任务标题，由 AI 智能一键生成合理的动作分解步骤"
                >
                  {isAiLoading ? (
                    <div className="w-3 h-3 border-2 border-amber-600/30 border-t-amber-600 rounded-full animate-spin shrink-0" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse-subtle shrink-0" />
                  )}
                  <span>{isAiLoading ? 'AI 拆解中...' : 'AI 智能一键拆解'}</span>
                </button>
              )}
            </div>

            {/* Helper block when empty */}
            {substeps.length === 0 && (
              <div className="text-center py-4.5 bg-neutral-50 rounded-xl border border-dashed border-neutral-200 space-y-2">
                <AlertCircle className="w-4 h-4 text-neutral-400 mx-auto" />
                <p className="text-[11px] text-neutral-400 leading-normal max-w-sm mx-auto px-4">
                  还没有添加子任务。可以在下方直接手动增加，或者填写标题后点击右上角使用 **AI 一键智能拆解** 快速生成极速任务地图。
                </p>
              </div>
            )}

            {/* Added substeps scroll lists */}
            {substeps.length > 0 && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1" id="create-modal-substeps-list">
                {substeps.map((step, idx) => (
                  <div 
                    key={step.id} 
                    className="flex items-center justify-between p-2.5 bg-neutral-50 border border-neutral-100 rounded-xl group hover:bg-neutral-100/50 duration-75"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                      <span className="text-[10px] font-mono text-neutral-400 font-bold shrink-0">
                        步骤 {idx + 1}
                      </span>
                      <span className="text-xs text-neutral-700 font-medium truncate">
                        {step.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubstep(step.id)}
                      className="text-neutral-300 hover:text-rose-500 p-0.5 rounded-md transition duration-75"
                      title="移除步骤"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input form element specifically for manual substeps additions */}
            <div className="flex space-x-2">
              <input
                type="text"
                value={newStepText}
                onChange={(e) => setNewStepText(e.target.value)}
                placeholder="键入子任务细节动作，回车或确定以加入清单..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubstep(e);
                  }
                }}
                className="flex-1 px-3.5 py-2 bg-neutral-50 hover:bg-neutral-100/30 text-xs font-semibold placeholder-neutral-400 text-neutral-700 border border-neutral-200 focus:border-neutral-400 focus:bg-white rounded-xl outline-hidden"
                id="create-manual-step-input"
              />
              <button
                type="button"
                onClick={handleAddSubstep}
                className="px-3 bg-neutral-800 hover:bg-neutral-900 text-white rounded-xl text-xs font-semibold cursor-pointer active:scale-95 duration-100"
                id="create-manual-step-add-btn"
              >
                添加步骤
              </button>
            </div>
          </div>

          {/* Footer Save Row CTA Buttons */}
          <div className="flex items-center justify-end space-x-2.5 pt-4 border-t border-neutral-100 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="px-4.5 py-2 border border-neutral-200 text-neutral-500 hover:text-neutral-700 hover:bg-neutral-50 text-xs font-bold rounded-xl cursor-pointer duration-100"
              id="cancel-create-btn"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="px-5 py-2 bg-neutral-900 hover:bg-neutral-950 disabled:bg-neutral-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md cursor-pointer duration-100 active:scale-95"
              id="confirm-create-btn"
            >
              确认新建
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
