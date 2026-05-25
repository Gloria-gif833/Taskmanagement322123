import React, { useState, useEffect } from 'react';
import { Settings, Sparkles, CheckSquare, Trash, HelpCircle, Check, Flame, Clock, Trophy } from 'lucide-react';
import { Task, Priority, SubStep } from './types';
import { INITIAL_MOCK_TASKS } from './data/mockData';
import { SupabaseService } from './services/supabaseService';
import { calculateTaskWeight } from './utils/taskUtils';

// Components
import InputSection from './components/InputSection';
import TabsSection from './components/TabsSection';
import TaskCard from './components/TaskCard';
import TaskDrawer from './components/TaskDrawer';
import SettingsModal from './components/SettingsModal';
import StatsSection from './components/StatsSection';
import PriorityFilter, { PriorityFilterType } from './components/PriorityFilter';
import TaskTypeFilter, { TaskTypeFilterType } from './components/TaskTypeFilter';
import SearchBar from './components/SearchBar';
import CreateTaskModal from './components/CreateTaskModal';
import TaskAnalysisView from './components/TaskAnalysisView';
import PrintPreviewModal from './components/PrintPreviewModal';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentTab, setCurrentTab] = useState<'active' | 'completed'>('active');
  const [selectedTaskTypeFilter, setSelectedTaskTypeFilter] = useState<TaskTypeFilterType>('single');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState<PriorityFilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'board' | 'stats' | 'analysis'>('board');
  
  // Custom states for the pristine in-app PDF Print Preview Overlay
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printPreviewMode, setPrintPreviewMode] = useState<'single' | 'report'>('single');
  const [printTargetTask, setPrintTargetTask] = useState<Task | null>(null);

  // Custom dialog state for elegant deletion confirmation
  const [taskToDeleteId, setTaskToDeleteId] = useState<string | null>(null);

  // Drag and drop index states
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [draggedOverIndex, setDraggedOverIndex] = useState<number | null>(null);

  // Initialize service
  const dbService = SupabaseService.getInstance();

  // Load tasks on boot
  useEffect(() => {
    const loadTasks = async () => {
      const data = await dbService.fetchTasks();
      if (data && data.length > 0) {
        // Heal/Migrate any malformed recurring tasks from previous builds/versions
        let modified = false;
        const healedData = data.map(t => {
          let updated = { ...t };
          
          // Case 1: Deadline is set to 'recurring' because of parameter shifting
          if (t.deadline === 'recurring') {
            updated.taskType = 'recurring';
            updated.deadline = undefined;
            // Shift back the fields
            updated.recurrenceInterval = (t.startDate as any) || 'daily';
            updated.startDate = undefined;
            updated.eventTime = t.recurrenceTime || '16:00';
            updated.reminderTime = t.eventTime || '15:00';
            updated.recurrenceTime = '09:00';
            modified = true;
          }
          
          // Case 2: General fallback for recurring tasks missing key fields
          if (updated.taskType === 'recurring') {
            if (!updated.eventTime) {
              updated.eventTime = '16:00';
              modified = true;
            }
            if (!updated.reminderTime) {
              updated.reminderTime = '15:00';
              modified = true;
            }
            if (!updated.recurrenceInterval) {
              updated.recurrenceInterval = 'daily';
              modified = true;
            }
          }
          return updated;
        });

        if (modified) {
          setTasks(healedData);
          healedData.forEach(async (taskToSave) => {
            await dbService.updateTask(taskToSave);
          });
        } else {
          setTasks(data);
        }
      } else {
        // First boot: load and save INITIAL_MOCK_TASKS
        setTasks(INITIAL_MOCK_TASKS);
        INITIAL_MOCK_TASKS.forEach(t => dbService.insertTask(t));
      }
    };
    loadTasks();
  }, []);

  // 截止日期为当天的未完成任务，使用浏览器原生 Notification API 推送提醒
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    // 获取本地时区的今天日期 (格式：YYYY-MM-DD)
    const localD = new Date();
    const yyyy = localD.getFullYear();
    const mm = String(localD.getMonth() + 1).padStart(2, '0');
    const dd = String(localD.getDate()).padStart(2, '0');
    const todayStr = `${yyyy}-${mm}-${dd}`;

    // 过滤出截止日期为今天且未完成的任务
    const activeTasksDueToday = tasks.filter(
      task => task.status === 'active' && task.deadline === todayStr
    );

    if (activeTasksDueToday.length > 0) {
      const titlesHash = activeTasksDueToday.map(t => t.id).join(',');
      
      const fireNotification = () => {
        // 利用 Session Storage 避免生命周期内相同待办集合重复弹窗骚扰用户
        const lastNotifiedHash = window.sessionStorage.getItem('last_notified`today_hash`');
        if (lastNotifiedHash === titlesHash) return;

        window.sessionStorage.setItem('last_notified`today_hash`', titlesHash);
        
        const titles = activeTasksDueToday.map(t => `· ${t.title}`).join('\n');
        new Notification('今日到期任务提醒 📅', {
          body: `您今天有 ${activeTasksDueToday.length} 项截至今天的未完成任务：\n${titles}\n请注意处理！`,
        });
      };

      if (Notification.permission === 'granted') {
        fireNotification();
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            fireNotification();
          }
        });
      }
    }
  }, [tasks]);

  // Update backend and local state simultaneously
  const saveTaskToStore = async (task: Task) => {
    await dbService.updateTask(task);
    setTasks(prev => prev.map(t => (t.id === task.id ? task : t)));
    
    // Sync active drawer task
    if (selectedTask && selectedTask.id === task.id) {
      setSelectedTask(task);
    }
  };

  // 1. Add Task action
  const handleAddTask = async (
    title: string,
    priority: Priority,
    deadline?: string,
    subSteps: SubStep[] = [],
    taskType: 'single' | 'recurring' = 'single',
    startDate?: string,
    recurrenceInterval?: 'daily' | 'weekly' | 'monthly' | 'yearly',
    recurrenceTime?: string,
    eventTime?: string,
    reminderTime?: string,
    description?: string
  ) => {
    const rawTask: Omit<Task, 'weight'> = {
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title,
      deadline,
      priority,
      status: 'active',
      subSteps: subSteps || [],
      createdAt: Date.now(),
      taskType,
      startDate,
      recurrenceInterval,
      recurrenceTime,
      eventTime,
      reminderTime,
      recurrenceCompletedCount: 0,
      description
    };

    // Calculate dynamic smart sort weight
    const weight = calculateTaskWeight(rawTask);
    const newTask: Task = { ...rawTask, weight };

    await dbService.insertTask(newTask);
    setTasks(prev => [newTask, ...prev]);
  };

  // 2. Circle Checkbox Quick Check action
  const handleToggleComplete = async (taskId: string) => {
    const target = tasks.find(t => t.id === taskId);
    if (!target) return;

    const nextStatus = target.status === 'active' ? 'completed' : 'active';
    const isNowCompleted = nextStatus === 'completed';

    const updated: Task = {
      ...target,
      status: nextStatus,
      completedAt: isNowCompleted ? Date.now() : undefined,
      recurrenceCompletedCount: (target.taskType === 'recurring' && isNowCompleted)
        ? (target.recurrenceCompletedCount || 0) + 1
        : (target.recurrenceCompletedCount || 0)
    };
    
    // Force complete all steps or clear them depending on state transition
    if (nextStatus === 'completed') {
      updated.subSteps = updated.subSteps.map(s => ({ ...s, completed: true }));
    } else {
      updated.subSteps = updated.subSteps.map(s => ({ ...s, completed: false }));
    }

    updated.weight = calculateTaskWeight(updated);
    await saveTaskToStore(updated);
  };

  // 3. Delete confirmation triggers
  const handleConfirmDelete = async () => {
    if (!taskToDeleteId) return;
    
    await dbService.deleteTask(taskToDeleteId);
    setTasks(prev => prev.filter(t => t.id !== taskToDeleteId));
    
    if (selectedTask && selectedTask.id === taskToDeleteId) {
      setSelectedTask(null);
    }
    
    setTaskToDeleteId(null);
  };

  // 4. Update core elements from within Drawer/Substeps edits
  const handleUpdateTaskFromDrawer = async (updatedTask: Task) => {
    // Re-verify auto weights score
    updatedTask.weight = calculateTaskWeight(updatedTask);
    await saveTaskToStore(updatedTask);
  };

  // 5. Handlers for manual drag-reorder priorities adjustments
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedOverIndex !== index) {
      setDraggedOverIndex(index);
    }
  };

  const handleDragLeave = () => {
    setDraggedOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDraggedOverIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      handleDragEnd();
      return;
    }

    // Capture the existing weight list sorted descending
    const sortedExistingWeights = [...currentList].map(t => t.weight).sort((a, b) => b - a);

    const reorderedList = [...currentList];
    const [draggedItem] = reorderedList.splice(draggedIndex, 1);
    reorderedList.splice(targetIndex, 0, draggedItem);

    // Build unique ID to weight dictionary mapping
    const weightUpdates: Record<string, number> = {};
    reorderedList.forEach((task, idx) => {
      weightUpdates[task.id] = sortedExistingWeights[idx] !== undefined ? sortedExistingWeights[idx] : (20000 - idx * 1000);
    });

    const tasksWithNewWeights = tasks.map(t => {
      if (weightUpdates[t.id] !== undefined) {
        const updated = {
          ...t,
          weight: weightUpdates[t.id]
        };
        dbService.updateTask(updated); // Save to remote storage
        return updated;
      }
      return t;
    });

    setTasks(tasksWithNewWeights);
    handleDragEnd();
  };

  // Filter & automatic sort execution
  const activeTasksSorted = tasks
    .filter(t => t.status === 'active')
    .sort((a, b) => b.weight - a.weight); // Descending smart weight score: system automatically calcules weight!

  const completedTasksSorted = tasks
    .filter(t => t.status === 'completed')
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));

  const totalActiveCount = activeTasksSorted.length;
  const totalCompletedCount = completedTasksSorted.length;

  // The unfiltered list belonging to the current selected state tab (active/completed)
  const statusUnfilteredList = currentTab === 'active' ? activeTasksSorted : completedTasksSorted;

  // Filter tasks by search query keywords
  const searchFilteredList = statusUnfilteredList.filter(t =>
    t.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Compute exact task counts for each task type within the currently viewed state tab
  const taskTypeFilterCounts: Record<TaskTypeFilterType, number> = {
    single: searchFilteredList.filter(t => (t.taskType || 'single') === 'single').length,
    recurring: searchFilteredList.filter(t => t.taskType === 'recurring').length,
  };

  // Step 1 Filtering: Filter by selected task type (single / recurring)
  const typeFilteredList = searchFilteredList.filter(t => (t.taskType || 'single') === selectedTaskTypeFilter);

  // Step 2 Filtering: Compute exact task counts for each priority tag within the typ-scoped list
  const priorityFilterCounts: Record<PriorityFilterType, number> = {
    all: typeFilteredList.length,
    P0: typeFilteredList.filter(t => t.priority === 'P0').length,
    P1: typeFilteredList.filter(t => t.priority === 'P1').length,
    P2: typeFilteredList.filter(t => t.priority === 'P2').length,
    P3: typeFilteredList.filter(t => t.priority === 'P3').length,
  };

  // Determine the final list of tasks rendered to the board
  const currentList = selectedPriorityFilter === 'all'
    ? typeFilteredList
    : typeFilteredList.filter(t => t.priority === selectedPriorityFilter);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-neutral-800 selection:text-white antialiased flex flex-col justify-between" id="root-board-layout">
      
      {/* Dynamic Header container */}
      <header className="bg-white border-b border-neutral-100 py-3 px-4 md:px-8 tracking-tight sticky top-0 z-20 shrink-0">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer select-none" onClick={() => setCurrentView('board')}>
            <span className="p-2 bg-neutral-900 text-white rounded-xl flex items-center justify-center">
              <CheckSquare className="w-5 h-5 leading-none shrink-0" />
            </span>
            <div>
              <h1 className="text-base font-bold text-neutral-900 tracking-tight flex items-center gap-1.5 leading-none">
                智能任务看板
                <span className="text-[10px] bg-neutral-100 text-neutral-600 font-medium px-1.5 py-0.5 rounded-full border border-neutral-200">
                  自动排序
                </span>
                {currentView === 'stats' && (
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 font-extrabold px-2 py-0.5 rounded-md border border-emerald-200/50">
                    📊 效率统计
                  </span>
                )}
                {currentView === 'analysis' && (
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded-md border border-indigo-200/50">
                    🗺️ 任务分析视图
                  </span>
                )}
              </h1>
              <p className="text-[11px] text-neutral-400 mt-1 leading-none font-medium">Auto-prioritized execution board</p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            {currentView === 'board' ? (
              <>
                <button
                  onClick={() => setCurrentView('stats')}
                  className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-2 border border-emerald-100 hover:border-emerald-250 text-emerald-700 hover:text-emerald-800 text-xs font-bold rounded-xl bg-emerald-50/50 hover:bg-emerald-50 cursor-pointer transition-all duration-150"
                  id="view-stats-nav-btn"
                  title="查看过去7天效率分析"
                >
                  <span>📊 效率分析</span>
                </button>
                <button
                  onClick={() => setCurrentView('analysis')}
                  className="inline-flex items-center space-x-1.5 px-3 py-2 border border-indigo-100 hover:border-indigo-250 text-indigo-700 hover:text-indigo-850 text-xs font-bold rounded-xl bg-indigo-50/50 hover:bg-indigo-50 cursor-pointer transition-all duration-150"
                  id="view-analysis-nav-btn"
                  title="查看任务详细规划与打卡日历视图"
                >
                  <span>🗺️ 任务分析视图</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => setCurrentView('board')}
                className="inline-flex items-center space-x-1 px-3 py-2 border border-neutral-200 text-neutral-600 hover:text-neutral-800 text-xs font-bold rounded-xl bg-white hover:bg-neutral-50 cursor-pointer transition-all duration-150"
                id="view-board-nav-btn"
              >
                <span>⬅️ 返回看板</span>
              </button>
            )}

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 border border-neutral-200 text-neutral-600 hover:text-neutral-800 rounded-xl bg-white hover:bg-neutral-50 cursor-pointer transition-colors"
              title="高级配置"
              id="top-settings-btn"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Board Layout viewport */}
      {currentView === 'stats' ? (
        <main className="max-w-4xl w-full mx-auto p-4 md:p-8 flex-1 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              onClick={() => setCurrentView('board')}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 border border-neutral-250 text-neutral-700 hover:text-neutral-900 bg-white hover:bg-neutral-50 rounded-xl text-xs font-bold transition duration-100 cursor-pointer shadow-3xs"
              id="stats-back-to-board-btn"
            >
              <span>⬅️ 返回待办看板</span>
            </button>
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider font-mono">
              PERFORMANCE ARCHIVE / 过去7天效能分析
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-neutral-100/80 shadow-xs flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center font-bold">
                📈
              </span>
              <div>
                <h2 className="text-sm font-bold text-neutral-900 tracking-tight">过去7天效率完成统计</h2>
                <p className="text-xs text-neutral-400 mt-0.5 font-medium">多维打卡频率曲线及关键优先级时限完成比率</p>
              </div>
            </div>
            <div className="text-right hidden sm:block">
              <span className="text-[10px] font-mono font-bold text-neutral-400 inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> SYSTEM: LIVE COMPILING
              </span>
            </div>
          </div>

          {/* Dynamic completed analytics charts statistics */}
          <StatsSection tasks={tasks} />

          <div className="text-center py-6">
            <button
              onClick={() => setCurrentView('board')}
              className="px-6 py-3 bg-neutral-900 hover:bg-neutral-950 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer duration-100 active:scale-95"
            >
              返回主看板添加/处理任务
            </button>
          </div>
        </main>
      ) : currentView === 'analysis' ? (
        <main className="max-w-4xl w-full mx-auto p-4 md:p-8 flex-1 space-y-6 animate-fadeIn">
          <TaskAnalysisView
            tasks={tasks}
            onBackToBoard={() => setCurrentView('board')}
            onSelectTask={(t) => setSelectedTask(t)}
            onPrintReport={() => {
              setPrintPreviewMode('report');
              setIsPrintPreviewOpen(true);
            }}
          />
        </main>
      ) : (
        <main className="max-w-4xl w-full mx-auto p-4 md:p-8 flex-1 space-y-6">
          
          {/* Module 1: Top Rapid Entry Bar */}
          <InputSection onOpenCreate={() => setIsCreateOpen(true)} />

          {/* Board List Section Area */}
          <div className="space-y-4">
            
            {/* Module 2: State label pages switcher tabs */}
            <div className="flex items-center justify-between pb-1 flex-wrap gap-3">
              <TabsSection
                currentTab={currentTab}
                onChangeTab={(tab) => {
                  setCurrentTab(tab);
                  setSelectedTaskTypeFilter('single');
                  setSelectedPriorityFilter('all');
                  setSearchQuery(''); // Optionally reset search query on tab change for clean focus
                }}
                activeCount={totalActiveCount}
                completedCount={totalCompletedCount}
              />

              {/* Smart Heuristic sorting logic tips */}
              {currentTab === 'active' && totalActiveCount > 0 && (
                <span className="text-[11px] text-neutral-400 inline-flex items-center space-x-1.5 font-medium bg-neutral-100/50 rounded-lg px-2.5 py-1.5 border border-dashed border-neutral-200">
                  <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse-subtle" />
                  <span>智能引擎实时排序，您也可以拖动卡片自定义调整优先级顺序</span>
                </span>
              )}
            </div>

            {/* Quick interactive search input bar */}
            <SearchBar value={searchQuery} onChange={setSearchQuery} />

            {/* Sequential filtering navigation section */}
            <div className="bg-white p-4 rounded-xl border border-neutral-100/80 shadow-xs space-y-4">
              <TaskTypeFilter
                selectedType={selectedTaskTypeFilter}
                onChangeType={(type) => {
                  setSelectedTaskTypeFilter(type);
                  setSelectedPriorityFilter('all');
                }}
                counts={taskTypeFilterCounts}
              />
              <hr className="border-t border-neutral-100 border-dashed" />
              <PriorityFilter
                selectedPriority={selectedPriorityFilter}
                onChangePriority={setSelectedPriorityFilter}
                counts={priorityFilterCounts}
              />
            </div>

            {/* Module 3: Dynamic Board Cards list scroller */}
            <div className="space-y-1" id="vertical-cards-scroller">
              {currentList.length > 0 ? (
                currentList.map((task, idx) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    index={idx}
                    onSelectTask={(t) => setSelectedTask(t)}
                    onToggleComplete={(id) => { handleToggleComplete(id); }}
                    onDeleteRequest={(id) => setTaskToDeleteId(id)}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDragEnd={handleDragEnd}
                    onDrop={handleDrop}
                    isDragging={draggedIndex === idx}
                    isDragOver={draggedOverIndex === idx}
                  />
                ))
              ) : (
                <div className="text-center py-20 bg-white border border-neutral-100 rounded-2xl p-6 space-y-3.5 shadow-xs" id="empty-state-card">
                  {currentTab === 'active' ? (
                    <>
                      <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                        <Trophy className="w-6 h-6 shrink-0" />
                      </div>
                      <div className="space-y-1 mx-auto text-center max-w-sm">
                        <h3 className="text-sm font-semibold text-neutral-800">万事俱备，当前无待办！</h3>
                        <p className="text-xs text-neutral-400 leading-relaxed">
                          您的待办列表目前是干净的。快在上方键入新的任务，体验结合到期警示与智能权重自动排序的极速效率系统吧。
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-11 h-11 rounded-full bg-neutral-50 text-neutral-400 flex items-center justify-center mx-auto">
                        <Clock className="w-5 h-5 shrink-0" />
                      </div>
                      <div className="space-y-1 mx-auto text-center">
                        <h3 className="text-xs font-semibold text-neutral-500">尚无已完成的任务</h3>
                        <p className="text-[11px] text-neutral-400 max-w-xs mx-auto">
                          完成主看析卡片最左侧的打卡，或是将步骤拆解完成至 100%，成果归档将在此展示。
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {/* Footer Branding section */}
      <footer className="py-6 border-t border-neutral-100 bg-white shrink-0 mt-8">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-1.5 leading-none">
          <p className="text-xs font-semibold text-neutral-700 tracking-tight">智能任务看板 — Next-Action Planning Suite</p>
          <p className="text-[10px] text-neutral-400 font-medium">支持截止日期四色警示体系、自动权重排序及AI一键步骤折叠拓展</p>
        </div>
      </footer>

      {/* Right Drawer: 任务详情与步骤拆解抽屉 */}
      <TaskDrawer
        task={selectedTask}
        isOpen={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onUpdateTask={handleUpdateTaskFromDrawer}
        onPrintTask={(t) => {
          setPrintTargetTask(t);
          setPrintPreviewMode('single');
          setIsPrintPreviewOpen(true);
        }}
      />

      {/* New Task creation overlay workflow */}
      <CreateTaskModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onAddTask={handleAddTask}
      />

      {/* Settings configuration overlay panel */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Pristine Document-style Interactive Print Preview Modal overlay */}
      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        onClose={() => {
          setIsPrintPreviewOpen(false);
          setPrintTargetTask(null);
        }}
        mode={printPreviewMode}
        task={printTargetTask}
        tasks={tasks}
      />

      {/* Deletion confirmation dialog box (safe for container sandbox alert/confirms) */}
      {taskToDeleteId && (
        <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4" id="confirm-deletion-overlay">
          <div className="bg-white rounded-xl w-full max-w-sm shadow-xl p-5 border border-neutral-100 space-y-4">
            <div className="space-y-1.5">
              <h4 className="text-sm font-semibold text-neutral-800">确认删除该任务？</h4>
              <p className="text-xs text-neutral-400 leading-normal">
                此任务下的所有已拆解子步骤也将会被一同永久删除。该操作将无法挽回，是否确实要执行？
              </p>
            </div>
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setTaskToDeleteId(null)}
                className="px-3.5 py-1.5 border border-neutral-200 text-neutral-500 hover:text-neutral-700 text-xs font-medium rounded-lg hover:bg-neutral-50 cursor-pointer duration-100"
                id="cancel-delete-modal-btn"
              >
                取消
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium rounded-lg cursor-pointer duration-100"
                id="confirm-delete-modal-btn"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
