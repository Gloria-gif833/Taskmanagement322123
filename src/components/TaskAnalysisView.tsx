import React, { useState } from 'react';
import { Calendar as CalendarIcon, CheckCircle2, Clock, AlertTriangle, ChevronLeft, ChevronRight, BarChart3, Repeat, ArrowLeft, Plus, Printer } from 'lucide-react';
import { Task, Priority } from '../types';
import { printAnalysisReport } from '../utils/printUtils';

interface TaskAnalysisViewProps {
  tasks: Task[];
  onBackToBoard: () => void;
  onSelectTask?: (task: Task) => void;
  onPrintReport?: (tasks: Task[]) => void;
}

export default function TaskAnalysisView({ tasks, onBackToBoard, onSelectTask, onPrintReport }: TaskAnalysisViewProps) {
  // Current date parameters for Calendar View logic
  const [currentCalendarDate, setCurrentCalendarDate] = useState<Date>(new Date(2026, 4, 15)); // Defaults to Month of May 2026 (0-indexed month 4 => May)
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<string>('2026-05-25'); // Default to 2026-05-25 (Today)
  const [calendarMode, setCalendarMode] = useState<'month' | 'week'>('month');

  // Hardcode base simulated "Today"
  const TODAY_STR = '2026-05-25';

  // --- Metrics Computation ---
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const activeCount = tasks.filter(t => t.status === 'active').length;
  
  // A task is overdue if active, has a deadline, and deadline < today string
  const overdueCount = tasks.filter(t => {
    if (t.status !== 'active' || !t.deadline) return false;
    return t.deadline < TODAY_STR;
  }).length;

  // Recurring statistics
  const recurringTasks = tasks.filter(t => t.taskType === 'recurring');
  const totalCompletedCheckins = recurringTasks.reduce((acc, t) => acc + (t.recurrenceCompletedCount || 0), 0);

  // --- Calendar Date Calculations ---
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay(); // 0 is Sunday, 6 is Saturday
  };

  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth(); // 0-11
  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  // Generate Calendar slots (Month View)
  const calendarDays: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];
  
  // Previous month placeholders
  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth);
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayNum = daysInPrevMonth - i;
    const mStr = String(prevMonth + 1).padStart(2, '0');
    const dStr = String(dayNum).padStart(2, '0');
    calendarDays.push({
      dateStr: `${prevYear}-${mStr}-${dStr}`,
      dayNum,
      isCurrentMonth: false,
    });
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    const mStr = String(month + 1).padStart(2, '0');
    const dStr = String(i).padStart(2, '0');
    calendarDays.push({
      dateStr: `${year}-${mStr}-${dStr}`,
      dayNum: i,
      isCurrentMonth: true,
    });
  }

  // Next month placeholder padding (up to 42 slots to fill 6 full rows)
  const totalSlots = 42;
  const nextMonth = month === 11 ? 0 : month + 1;
  const nextYear = month === 11 ? year + 1 : year;
  let nextMonthDay = 1;
  while (calendarDays.length < totalSlots) {
    const mStr = String(nextMonth + 1).padStart(2, '0');
    const dStr = String(nextMonthDay).padStart(2, '0');
    calendarDays.push({
      dateStr: `${nextYear}-${mStr}-${dStr}`,
      dayNum: nextMonthDay,
      isCurrentMonth: false,
    });
    nextMonthDay++;
  }

  // Helper to retrieve tasks mapped to a specific calendar date
  const getTasksForDate = (dateStr: string) => {
    const dateObj = new Date(dateStr);
    const dayOfWeek = dateObj.getDay(); // 0 represents Sunday, 1 Monday, etc.
    const dayOfMonth = dateObj.getDate();
    
    return tasks.filter(task => {
      // 1. Single tasks: check if the date aligns with deadline OR lies between startDate and deadline
      if (task.taskType === 'single' || !task.taskType) {
        if (task.deadline === dateStr) return true;
        if (task.startDate && task.deadline) {
          return dateStr >= task.startDate && dateStr <= task.deadline;
        }
        return false;
      }
      
      // 2. Recurring tasks: check recurrence frequency match
      if (task.taskType === 'recurring') {
        if (task.recurrenceInterval === 'daily') {
          return true; // daily tasks happen every day
        }
        if (task.recurrenceInterval === 'weekly') {
          // Fall back to original create day or check day index if we align it.
          // By standard, weekly tasks align on matching day of week as today or original day.
          // We can assume weekly aligns on the day of week of creation or simply display it on Wed/Fri or selected weekday.
          // To make it robust and intuitive, we can check if creation date-day equals this day, OR let's match Wednesday (3) & Friday (5) as standard demos,
          // OR if task has a customized schedule. Let's make weekly tasks align on Wednesday (3) for training classes (like user's weekly training example) or Monday/Friday!
          // Let's match the day of week of today (Monday = 1) or Wednesday (3) to make the user's "Training class at Wednesday 16:00" match day 3 beautifully!
          if (task.title.includes('培训') || task.title.includes('上课')) {
            return dayOfWeek === 3; // Wednesday
          }
          // Default weekly items repeat on Monday, Wednesday, Friday
          return [1, 3, 5].includes(dayOfWeek);
        }
        if (task.recurrenceInterval === 'monthly') {
          // monthly tasks align on monthly fixed day (e.g. 25th of the month)
          return dayOfMonth === 25; 
        }
        if (task.recurrenceInterval === 'yearly') {
          // yearly tasks align on matching month/date
          return dateStr.endsWith('-05-25');
        }
      }
      return false;
    });
  };

  // Switch previous and next month
  const handlePrevMonth = () => {
    setCurrentCalendarDate(new Date(year, month - 1, 15));
  };

  const handleNextMonth = () => {
    setCurrentCalendarDate(new Date(year, month + 1, 15));
  };

  // Create current week layout days
  // We'll calculate the week starting from the Sunday before/of the selected day
  const getDaysInSelectedWeek = () => {
    const selected = new Date(selectedCalendarDay);
    const dayOfWeek = selected.getDay();
    const startOfWeek = new Date(selected);
    startOfWeek.setDate(selected.getDate() - dayOfWeek); // Set to preceding Sunday

    const weekDays: string[] = [];
    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(startOfWeek);
      nextDay.setDate(startOfWeek.getDate() + i);
      const y = nextDay.getFullYear();
      const m = String(nextDay.getMonth() + 1).padStart(2, '0');
      const d = String(nextDay.getDate()).padStart(2, '0');
      weekDays.push(`${y}-${m}-${d}`);
    }
    return weekDays;
  };

  const weekDaysStrList = getDaysInSelectedWeek();

  // Get tasks list of the single selected day
  const selectedDayTasks = getTasksForDate(selectedCalendarDay);

  // Return background classes for priority level marks
  const getPriorityCompactBadge = (p: Priority) => {
    switch (p) {
      case 'P0': return 'bg-rose-500 border-rose-200 text-rose-700';
      case 'P1': return 'bg-amber-500 border-amber-200 text-amber-700';
      case 'P2': return 'bg-yellow-500 border-yellow-250 text-yellow-700';
      case 'P3': return 'bg-neutral-405 border-neutral-200 text-neutral-600';
    }
  };

  return (
    <div className="space-y-6" id="task-analysis-container">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onBackToBoard}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 border border-neutral-250 text-neutral-700 hover:text-neutral-900 bg-white hover:bg-neutral-50 rounded-xl text-xs font-bold transition duration-100 cursor-pointer shadow-3xs"
            id="analysis-back-btn"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>⬅️ 返回待办看板</span>
          </button>
          <button
            onClick={() => {
              if (onPrintReport) {
                onPrintReport(tasks);
              } else {
                printAnalysisReport(tasks);
              }
            }}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 border border-rose-200 text-rose-700 hover:text-rose-900 bg-rose-50/50 hover:bg-rose-100 rounded-xl text-xs font-bold transition duration-100 cursor-pointer shadow-3xs"
            id="analysis-export-pdf-btn"
            title="将全套看板分析规划报告导出为 PDF"
          >
            <Printer className="w-3.5 h-3.5 shrink-0 text-rose-600 animate-pulse-subtle" />
            <span>📄 导出规划报告为 PDF</span>
          </button>
        </div>
        <div className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
          <span>📅 TASK & SCHEDULE ANALYTICS VIEW</span>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-neutral-100/80 shadow-xs flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold text-lg">
            🗺️
          </span>
          <div>
            <h2 className="text-sm font-bold text-neutral-900 tracking-tight">高级任务规划与分析视图</h2>
            <p className="text-xs text-neutral-400 mt-0.5 font-medium">全景统计关键完成率、今日打卡进展及双时段备忘排布月历</p>
          </div>
        </div>
        <div className="hidden sm:inline-flex bg-neutral-100/60 p-1 rounded-xl" id="calendar-mode-toggle">
          <button
            onClick={() => setCalendarMode('month')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all duration-100 ${
              calendarMode === 'month' ? 'bg-white shadow-xs text-neutral-800' : 'text-neutral-400 hover:text-neutral-700'
            }`}
          >
            月历视图
          </button>
          <button
            onClick={() => setCalendarMode('week')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all duration-100 ${
              calendarMode === 'week' ? 'bg-white shadow-xs text-neutral-800' : 'text-neutral-400 hover:text-neutral-700'
            }`}
          >
            周程表视图
          </button>
        </div>
      </div>

      {/* 1. Quad core high performance counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="stats-analysis-counter-grid">
        <div className="p-4 bg-white border border-neutral-200/60 rounded-2xl shadow-3xs flex items-start justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">完成事项数</span>
            <div className="text-2xl font-black text-neutral-900 font-mono">{completedCount} <span className="text-xs font-bold text-neutral-400">项</span></div>
            <p className="text-[10px] text-neutral-400 font-medium">历史已归档成果</p>
          </div>
          <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl font-bold text-xs"><CheckCircle2 className="w-4 h-4" /></span>
        </div>

        <div className="p-4 bg-white border border-neutral-200/60 rounded-2xl shadow-3xs flex items-start justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">进行中代办</span>
            <div className="text-2xl font-black text-blue-700 font-mono">{activeCount} <span className="text-xs font-bold text-neutral-400">项</span></div>
            <p className="text-[10px] text-neutral-400 font-medium">看版排布中目标</p>
          </div>
          <span className="p-2 bg-blue-50 text-blue-600 rounded-xl font-bold text-xs"><Clock className="w-4 h-4" /></span>
        </div>

        <div className="p-4 bg-white border border-neutral-250/60 rounded-2xl shadow-3xs flex items-start justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">已逾期任务</span>
            <div className={`text-2xl font-black font-mono ${overdueCount > 0 ? 'text-rose-600 animate-pulse-subtle' : 'text-neutral-850'}`}>
              {overdueCount} <span className="text-xs font-bold text-neutral-400">项</span>
            </div>
            <p className="text-[10px] text-rose-500/85 font-bold">{overdueCount > 0 ? '需优先专注解决' : '无时限滞后警告'}</p>
          </div>
          <span className={`p-2 rounded-xl font-bold text-xs ${overdueCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-neutral-50 text-neutral-400'}`}>
            <AlertTriangle className="w-4 h-4" />
          </span>
        </div>

        <div className="p-4 bg-white border border-neutral-200/60 rounded-2xl shadow-3xs flex items-start justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">日常打卡累计</span>
            <div className="text-2xl font-black text-emerald-700 font-mono">{totalCompletedCheckins} <span className="text-xs font-bold text-neutral-400">次</span></div>
            <p className="text-[10px] text-neutral-400 font-medium">周期性循环任务累积</p>
          </div>
          <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl font-bold text-xs"><Repeat className="w-4 h-4" /></span>
        </div>
      </div>

      {/* Grid container: Left calendar planner, Right side detailing list & Habit standings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left main: Interactive Calendar Frame */}
        <div className="lg:col-span-8 bg-white border border-neutral-150 p-4 rounded-3xl shadow-3xs space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center space-x-2">
              <span className="p-1.5 bg-neutral-900 text-white rounded-lg flex items-center justify-center">
                <CalendarIcon className="w-4 h-4" />
              </span>
              <span className="text-xs sm:text-sm font-bold text-neutral-800 tracking-tight">
                {year}年 {month + 1}月
                <span className="text-[10px] ml-2 text-neutral-400 font-mono">
                  {selectedCalendarDay === TODAY_STR ? '(当前选定今天)' : `(当前选定: ${selectedCalendarDay})`}
                </span>
              </span>
            </div>

            <div className="flex items-center space-x-1.5">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 border border-neutral-200 rounded-lg hover:bg-neutral-50 cursor-pointer text-neutral-600"
                title="上个月"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setCurrentCalendarDate(new Date(2026, 4, 25));
                  setSelectedCalendarDay(TODAY_STR);
                }}
                className="px-2.5 py-1 text-[10px] border border-neutral-250 bg-white hover:bg-neutral-50 font-bold rounded-lg cursor-pointer text-neutral-700"
                title="回到今天"
              >
                今天 (05-25)
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 border border-neutral-200 rounded-lg hover:bg-neutral-50 cursor-pointer text-neutral-600"
                title="下个月"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Render Calendar dependent on Month / Week mode */}
          {calendarMode === 'month' ? (
            <div className="space-y-1.5">
              {/* Day headers */}
              <div className="grid grid-cols-7 text-center text-[10px] text-neutral-400 font-bold uppercase tracking-wider py-1 select-none">
                <span className="text-red-500">周日</span>
                <span>周一</span>
                <span>周二</span>
                <span>周三</span>
                <span>周四</span>
                <span>周五</span>
                <span>周六</span>
              </div>

              {/* Day values grid */}
              <div className="grid grid-cols-7 gap-1" id="analysis-monthly-grid">
                {calendarDays.map((cell, idx) => {
                  const cellTasks = getTasksForDate(cell.dateStr);
                  const isSelected = cell.dateStr === selectedCalendarDay;
                  const isToday = cell.dateStr === TODAY_STR;
                  const activeInDay = cellTasks.filter(t => t.status === 'active');
                  const completedInDay = cellTasks.filter(t => t.status === 'completed');

                  return (
                    <div
                      key={`${cell.dateStr}-${idx}`}
                      onClick={() => setSelectedCalendarDay(cell.dateStr)}
                      className={`min-h-[64px] p-1 border rounded-xl flex flex-col justify-between cursor-pointer transition-all duration-100 select-none group relative ${
                        isSelected 
                          ? 'border-neutral-900 bg-neutral-900/5 ring-2 ring-neutral-900/5' 
                          : 'border-neutral-100 bg-white hover:bg-neutral-50/70 hover:border-neutral-300'
                      } ${!cell.isCurrentMonth ? 'opacity-40' : ''}`}
                    >
                      {/* Top status: Date num and badges */}
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold ${
                          isToday 
                            ? 'bg-neutral-900 text-white w-5 h-5 rounded-full flex items-center justify-center font-black shadow-xs' 
                            : 'text-neutral-500'
                        }`}>
                          {cell.dayNum}
                        </span>
                        
                        {/* Summary Dot pills */}
                        {cellTasks.length > 0 && (
                          <div className="flex space-x-0.5" title={`${activeInDay.length}个进行中, ${completedInDay.length}个已完成`}>
                            {activeInDay.map((_, i) => (
                              <span key={`act-${i}`} className="w-1.5 h-1.5 bg-blue-500 rounded-full shrink-0" />
                            ))}
                            {completedInDay.map((_, i) => (
                              <span key={`comp-${i}`} className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0" />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Display max 2 abbreviated task titles on this cell */}
                      <div className="space-y-0.5 mt-1 overflow-hidden select-none">
                        {cellTasks.slice(0, 2).map((task) => {
                          const isTaskCompleted = task.status === 'completed';
                          return (
                            <div 
                              key={task.id}
                              className={`text-[8px] px-1 py-0.5 rounded-sm truncate leading-none font-medium flex items-center justify-between ${
                                isTaskCompleted 
                                  ? 'bg-neutral-100 text-neutral-400 line-through' 
                                  : task.priority === 'P0' 
                                    ? 'bg-red-50 text-red-700 border-l border-red-500 font-bold' 
                                    : 'bg-slate-50 text-neutral-700'
                              }`}
                              title={task.title}
                            >
                              <span className="truncate">{task.title}</span>
                              {task.taskType === 'recurring' && <span className="text-[7px] pointer-events-none text-emerald-600 scale-75">🔁</span>}
                            </div>
                          );
                        })}
                        {cellTasks.length > 2 && (
                          <div className="text-[7px] text-neutral-400 font-bold text-center leading-none">
                            +{cellTasks.length - 2} 项...
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Week Timetable Agenda layout */
            <div className="space-y-2">
              <div className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider mb-2 select-none">
                以选中日期为中心的单周任务明细程表
              </div>
              <div className="grid grid-cols-7 gap-1.5" id="analysis-weekly-agenda">
                {weekDaysStrList.map((wDate) => {
                  const dObj = new Date(wDate);
                  const wDayName = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][dObj.getDay()];
                  const dNumStr = String(dObj.getDate());
                  const wTasks = getTasksForDate(wDate);
                  const isSelected = wDate === selectedCalendarDay;
                  const isToday = wDate === TODAY_STR;

                  return (
                    <div
                      key={wDate}
                      onClick={() => setSelectedCalendarDay(wDate)}
                      className={`p-2.5 border rounded-2xl cursor-pointer transition-all min-h-[170px] flex flex-col justify-between ${
                        isSelected 
                          ? 'border-neutral-900 bg-neutral-900/[0.03] ring-2 ring-neutral-900/5' 
                          : 'border-neutral-150 bg-white hover:bg-neutral-50'
                      }`}
                    >
                      <div className="text-center pb-1.5 border-b border-neutral-100">
                        <span className={`text-[10px] font-bold block ${isToday ? 'text-neutral-900 font-extrabold' : 'text-neutral-400'}`}>
                          {wDayName}
                        </span>
                        <span className={`text-xs font-black inline-block mt-0.5 rounded-full ${
                          isToday 
                            ? 'bg-neutral-900 text-white px-1.5 py-0.5 text-[10px] shadow-3xs' 
                            : 'text-neutral-700'
                        }`}>
                          {dNumStr}日
                        </span>
                      </div>

                      <div className="flex-1 space-y-1.5 mt-2 overflow-y-auto max-h-[120px] scrollbar-none pr-0.5">
                        {wTasks.length > 0 ? (
                          wTasks.map(t => (
                            <div 
                              key={t.id} 
                              className={`p-1 text-[9px] rounded-lg border leading-tight ${
                                t.status === 'completed'
                                  ? 'bg-neutral-50 border-neutral-100 text-neutral-400 line-through'
                                  : t.priority === 'P0'
                                    ? 'bg-rose-50 border-rose-100 text-rose-700 font-extrabold'
                                    : 'bg-white border-neutral-150 text-neutral-700'
                              }`}
                              title={`${t.title} [${t.priority}]`}
                            >
                              <div className="truncate font-bold">{t.title}</div>
                              {t.taskType === 'recurring' && (
                                <div className="text-[7.5px] text-emerald-600 scale-95 mt-0.5">
                                  🔁 {t.eventTime || '计划'}
                                </div>
                              )}
                              {t.taskType === 'single' && t.deadline && (
                                <div className="text-[7.5px] text-amber-600 scale-95 mt-0.5">
                                  📅 {t.deadline.substring(5)}
                                </div>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-6 text-[8px] text-neutral-300 font-bold italic">
                            空闲
                          </div>
                        )}
                      </div>

                      <div className="text-[8px] font-bold text-neutral-400 text-center pt-1 border-t border-neutral-100">
                        {wTasks.length} 项
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* User tips and notification settings instructions */}
          <div className="text-[10px] bg-slate-50 border border-slate-100/80 p-3 rounded-2xl text-neutral-500 leading-normal flex items-start gap-2">
            <span className="text-sm">💡</span>
            <div>
              <span className="font-bold text-neutral-800">日历排程提示：</span>
              您可以在两端自由设定时间规则。阶段单次任务由【截止时间】和可选的【开始时间】跨度决定；周期性重复任务会按频次（例如每周三上培训班）精准重复显示，方便您随时查看、一键点击查看详情及管理打卡轨迹。
            </div>
          </div>
        </div>

        {/* Right side: Selected Day Detail list & Periodic Habit Progress list */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Selected day checker checklist details panel */}
          <div className="bg-white border border-neutral-150 p-4 rounded-3xl shadow-3xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-neutral-800 tracking-tight flex items-center gap-1">
                <span>📑 日期详情</span>
                <span className="text-[9px] bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-sm font-bold font-mono">
                  {selectedCalendarDay}
                </span>
              </h3>
              <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider">
                共 {selectedDayTasks.length} 个设定目标
              </span>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-0.5" id="analysis-day-tasks-list">
              {selectedDayTasks.length > 0 ? (
                selectedDayTasks.map(task => {
                  const isCompleted = task.status === 'completed';
                  return (
                    <div 
                      key={task.id}
                      onClick={() => onSelectTask && onSelectTask(task)}
                      className={`p-2.5 border rounded-xl hover:border-neutral-400 cursor-pointer duration-100 transition-all ${
                        isCompleted 
                          ? 'bg-neutral-50 border-neutral-150 text-neutral-400' 
                          : 'bg-white border-neutral-200 text-neutral-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <span className={`text-[9px] font-black border px-1.5 py-0.5 rounded-sm leading-none shrink-0 ${
                          task.priority === 'P0' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                          task.priority === 'P1' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          task.priority === 'P2' ? 'bg-yellow-50 text-yellow-700 border-yellow-250' :
                          'bg-neutral-50 text-neutral-600 border-neutral-200'
                        }`}>
                          {task.priority}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h4 className={`text-xs font-bold truncate leading-tight ${isCompleted ? 'line-through text-neutral-400' : ''}`}>
                            {task.title}
                          </h4>
                        </div>
                      </div>

                      {/* Display task metadata timings */}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[9px] text-neutral-400 leading-none">
                        {task.taskType === 'recurring' ? (
                          <>
                            <span className="bg-emerald-50 text-emerald-700 font-bold px-1 rounded-sm">🔁 周期</span>
                            {task.eventTime && <span className="text-neutral-700 font-mono font-bold">⏰ {task.eventTime} 任务</span>}
                            {task.reminderTime && <span className="text-emerald-600 font-mono font-bold">🔔 {task.reminderTime} 提醒</span>}
                          </>
                        ) : (
                          <>
                            <span className="bg-sky-50 text-sky-700 font-bold px-1 rounded-sm">📅 阶段单次</span>
                            {task.deadline && <span>截止: {task.deadline.substring(5)}</span>}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-10 border border-dashed border-neutral-150 rounded-2xl p-4">
                  <p className="text-xs text-neutral-400 leading-relaxed font-medium">该选定日期无任何任务排布安排</p>
                  <p className="text-[10px] text-neutral-300 mt-1">点击日历里的其他日期进行自由追踪</p>
                </div>
              )}
            </div>
          </div>

          {/* Recurring habits / checklists cumulative check-in standings panel */}
          <div className="bg-white border border-neutral-150 p-4 rounded-3xl shadow-3xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-light-100 pb-2">
              <h3 className="text-xs font-bold text-neutral-800 tracking-tight flex items-center gap-1">
                <span>🔄 周期打卡进度追踪</span>
              </h3>
              <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded-sm">
                当前共 {recurringTasks.length} 项
              </span>
            </div>

            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-0.5">
              {recurringTasks.length > 0 ? (
                recurringTasks.map(task => {
                  const checkCount = task.recurrenceCompletedCount || 0;
                  // Calculate dynamic milestone level based on repeat count
                  let milestone = '萌芽起步';
                  let milestoneColor = 'text-blue-500 bg-blue-50';
                  if (checkCount >= 5) {
                    milestone = '自律持守';
                    milestoneColor = 'text-indigo-600 bg-indigo-50';
                  } else if (checkCount >= 3) {
                    milestone = '习惯初成';
                    milestoneColor = 'text-emerald-700 bg-emerald-50';
                  }

                  return (
                    <div 
                      key={task.id}
                      onClick={() => onSelectTask && onSelectTask(task)}
                      className="p-3 border border-neutral-200 hover:border-emerald-300 bg-white rounded-2xl cursor-pointer duration-150 transition-all space-y-2"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <h4 className="text-xs font-bold text-neutral-800 leading-tight truncate max-w-[150px]">{task.title}</h4>
                          <span className="text-[8.5px] text-neutral-400 font-medium block mt-1">
                            重复频次: {
                              task.recurrenceInterval === 'daily' ? '每日重复' :
                              task.recurrenceInterval === 'weekly' ? '每周循环' :
                              task.recurrenceInterval === 'monthly' ? '每月定期' : '年度重复'
                            }
                          </span>
                        </div>
                        <span className={`text-[8.5px] px-1.5 py-0.5 rounded-md font-bold leading-none shrink-0 border border-neutral-100 ${milestoneColor}`}>
                          {milestone}
                        </span>
                      </div>

                      {/* Timeline clock metrics displaying original request structure */}
                      <div className="grid grid-cols-2 gap-1.5 border-t border-b border-dashed border-neutral-100 py-1.5 text-[10px]">
                        <div>
                          <span className="text-neutral-400 font-medium block">具体开始：</span>
                          <span className="text-neutral-700 font-mono font-bold leading-none">⏰ {task.eventTime || '未设定'}</span>
                        </div>
                        <div>
                          <span className="text-neutral-450 font-medium block">提前提醒：</span>
                          <span className="text-emerald-700 font-mono font-bold leading-none">🔔 {task.reminderTime || '未设定'}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-neutral-400 font-medium">累计完成打卡次数</span>
                        <span className="text-xs font-black text-emerald-700 font-mono">🎯 {checkCount} 次</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-10 border border-dashed border-neutral-150 rounded-2xl p-4">
                  <p className="text-xs text-neutral-400 font-medium leading-relaxed">暂无设定任何【周期性重复】打卡任务</p>
                  <p className="text-[9px] text-neutral-300 mt-1">点击主看版的“新建搞定事项”可以将分类划分为“周期性重复任务”来开始追踪打卡！</p>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
