import React, { useRef, useState } from 'react';
import { X, Printer, Copy, Check, FileText, Calendar, AlertCircle } from 'lucide-react';
import { Task } from '../types';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'single' | 'report';
  task?: Task | null;
  tasks?: Task[];
}

export default function PrintPreviewModal({
  isOpen,
  onClose,
  mode,
  task,
  tasks = []
}: PrintPreviewModalProps) {
  const [copied, setCopied] = useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  // Helper date formatter
  const formatDate = (timestamp?: string | number): string => {
    if (!timestamp) return '未设定';
    if (typeof timestamp === 'string') return timestamp;
    const d = new Date(timestamp);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const getPriorityLabel = (p: string) => {
    switch (p) {
      case 'P0': return '🚨 P0 紧急避险';
      case 'P1': return '🔥 P1 重要部署';
      case 'P2': return '⚡ P2 次要待办';
      default: return '☕ P3 日常琐事';
    }
  };

  // Safe Print Trigger
  const triggerNativePrint = () => {
    try {
      // Create independent printing stylesheet rules or just print the iframe/window
      const printContents = printAreaRef.current?.innerHTML;
      if (!printContents) return;

      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>${mode === 'single' ? `任务执行卡 - ${task?.title}` : '事项规划与统计分析报告'}</title>
              <style>
                body {
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
                  color: #1f2937;
                  background: white;
                  padding: 20px;
                  margin: 0;
                  line-height: 1.5;
                }
                @media print {
                  body { padding: 0; }
                }
              </style>
              <!-- Inject Tailwind CDN into the print popup to render styling flawlessly -->
              <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body onload="styleAndPrint()">
              <div class="max-w-4xl mx-auto p-6 md:p-12">
                ${printContents}
              </div>
              <script>
                function styleAndPrint() {
                  setTimeout(function() {
                    window.focus();
                    window.print();
                    setTimeout(function() {
                      window.close();
                    }, 500);
                  }, 500);
                }
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      } else {
        // Fallback print current window
        window.print();
      }
    } catch (e) {
      // Direct window option for sandbox
      window.print();
    }
  };

  // Markdown copy utility
  const copyAsPlainText = () => {
    let content = '';

    if (mode === 'single' && task) {
      content += `=== 任务档案清单: ${task.title} ===\n`;
      content += `优先级: ${getPriorityLabel(task.priority)}\n`;
      content += `分类大类: ${task.taskType === 'recurring' ? '周期重复任务' : '阶段单次任务'}\n`;
      content += `当前状态: ${task.status === 'completed' ? '已完成' : '进行中'}\n`;
      content += `创建时间: ${formatDate(task.createdAt)}\n`;
      if (task.taskType === 'recurring') {
        content += `周期频次: ${task.recurrenceInterval} | 执行时间: ${task.eventTime} | 提醒时间: ${task.reminderTime}\n`;
        content += `坚持打卡: ${task.recurrenceCompletedCount || 0}次\n`;
      } else {
        content += `开始时间: ${task.startDate || '未限定'}\n`;
        content += `截止日期: ${task.deadline || '未限定'}\n`;
      }
      if (task.description) {
        content += `\n补充详情说明:\n${task.description}\n`;
      }
      if (task.subSteps && task.subSteps.length > 0) {
        content += `\n子拆解动作:\n`;
        task.subSteps.forEach((s, idx) => {
          content += `${idx + 1}. [${s.completed ? 'x' : ' '}] ${s.title}\n`;
        });
      }
    } else {
      const activeCount = tasks.filter(t => t.status === 'active').length;
      const completedCount = tasks.filter(t => t.status === 'completed').length;
      content += `=== 双越日程 · 事项规划与全量统计报告 ===\n`;
      content += `汇总数据: 总计任务数 ${tasks.length} | 活跃进行中 ${activeCount} | 顺利归档已结 ${completedCount}\n\n`;
      content += `各事项详细列表：\n`;
      tasks.forEach((t, idx) => {
        content += `${idx + 1}. ${getPriorityLabel(t.priority)} | [${t.status === 'completed' ? '已完成' : '进行中'}] | [${t.taskType === 'recurring' ? '周期循环' : '单次任务'}] - ${t.title}\n`;
        if (t.deadline) content += `   截止时间: ${t.deadline}\n`;
        if (t.description) content += `   备考: ${t.description}\n`;
      });
    }

    navigator.clipboard.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-md flex flex-col justify-center items-center z-[100] p-4 font-sans animate-fade-in" id="print-preview-modal-overlay">
      
      {/* Top Banner & Warnings for Iframe sandboxes */}
      <div className="w-full max-w-4xl bg-rose-50 border border-rose-200 rounded-xl p-4 mb-3 flex items-start gap-3 shadow-md">
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <div className="text-xs text-rose-800 leading-relaxed space-y-1">
          <p className="font-bold">⚠️ 如果点击下方的“在新页面中唤醒打印”没有任何反应（因为浏览器 iframe 沙盒拦截了弹窗）：</p>
          <p className="font-medium">
            这是正常的安全策略保护。请在网页右上角点击 <span className="bg-rose-100 px-1 py-0.5 rounded font-bold text-rose-900">“在新窗口中打开设备/运行视图” (Launch window / Open in new tab)</span> 的圆形图标，展开在新网页页签后，所有打印/导出 PDF 的功能都将得到完美解锁，不再受到沙盒限制！
          </p>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-white rounded-2xl w-full max-w-4xl h-[82vh] shadow-2xl flex flex-col overflow-hidden border border-neutral-100">
        
        {/* Toolbar Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-neutral-800">📄 报告与 PDF 纸面排版预览</h3>
              <p className="text-[10px] text-neutral-400 font-semibold font-mono uppercase tracking-wider">A4 FORMAT LAYOUT - DESKTOP PROOF</p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={copyAsPlainText}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 border border-neutral-200 hover:border-neutral-300 rounded-lg text-xs font-bold text-neutral-600 hover:text-neutral-800 bg-white cursor-pointer hover:bg-neutral-50 shadow-3xs transition duration-100"
              id="preview-btn-copy"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>已复制纯文本报告</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>复制报告纯文本</span>
                </>
              )}
            </button>
            <button
              onClick={triggerNativePrint}
              className="inline-flex items-center space-x-1.5 px-4 py-1.5 bg-neutral-900 hover:bg-neutral-850 text-white rounded-lg text-xs font-black shadow-xs cursor-pointer hover:scale-[1.02] transition duration-150"
              id="preview-btn-print"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>在新页面中唤醒打印 (可以另存为PDF)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100 transition duration-100 cursor-pointer ml-1"
              id="preview-btn-close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Area simulating A4 Document */}
        <div className="flex-1 bg-neutral-100 overflow-y-auto p-6 md:p-10 flex justify-center custom-scrollbar">
          <div 
            ref={printAreaRef}
            className="bg-white w-full max-w-[800px] min-h-[1050px] shadow-lg border border-neutral-200/60 rounded-xl p-8 md:p-12 text-neutral-800 select-all"
            id="print-proof-sheet"
          >
            {/* RENDER CASE 1: Single Task Detail Summary Sheet */}
            {mode === 'single' && task && (
              <div className="space-y-6">
                
                {/* Header info */}
                <div className="border-b-2 border-neutral-900 pb-5">
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-mono">双越日程 · 事项履约档案</span>
                    <span className="text-[10px] font-mono text-neutral-400 font-bold bg-neutral-100 px-2 py-0.5 rounded">UUID/ID: {task.id.slice(0, 8)}</span>
                  </div>
                  <h1 className="text-2xl font-black text-neutral-900 tracking-tight leading-tight mb-3">
                    {task.title}
                  </h1>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-wider ${
                      task.priority === 'P0' ? 'bg-red-50 text-red-700 border-red-200 shadow-3xs' :
                      task.priority === 'P1' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      task.priority === 'P2' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      'bg-neutral-50 text-neutral-600 border-neutral-200'
                    }`}>
                      {getPriorityLabel(task.priority)}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold border border-neutral-200 bg-neutral-50 text-neutral-700">
                      {task.taskType === 'recurring' ? '🔁 周期重复性任务' : '📅 阶段单次待办'}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${
                      task.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-250'
                        : 'bg-indigo-50 text-indigo-800 border-indigo-200 animate-pulse'
                    }`}>
                      状态: {task.status === 'completed' ? '已完成归档 ✔' : '积极执行中 ⏳'}
                    </span>
                  </div>
                </div>

                {/* Properties Form Grid layout */}
                <div className="grid grid-cols-2 gap-4 bg-neutral-50 border border-neutral-100 rounded-xl p-4">
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">创建时间</div>
                    <div className="text-xs font-semibold text-neutral-850">{formatDate(task.createdAt)}</div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">最后运转状态</div>
                    <div className="text-xs font-semibold text-neutral-850">
                      {task.status === 'completed' ? '目标圆满达成' : '正按计划积极推进中'}
                    </div>
                  </div>

                  {task.taskType === 'recurring' ? (
                    <>
                      <div className="space-y-0.5 col-span-2 md:col-span-1">
                        <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">周期及频度</div>
                        <div className="text-xs font-semibold text-neutral-800">
                          {task.recurrenceInterval === 'daily' ? '每日循环' :
                           task.recurrenceInterval === 'weekly' ? '每周循环' :
                           task.recurrenceInterval === 'monthly' ? '每月定期打卡' : '年度定期'}
                        </div>
                      </div>
                      <div className="space-y-0.5 col-span-2 md:col-span-1">
                        <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">执行与提示时间</div>
                        <div className="text-xs font-semibold text-neutral-800">
                          执行：{task.eventTime || '16:00'} (提醒时间: {task.reminderTime || '15:00'})
                        </div>
                      </div>
                      <div className="space-y-0.5 col-span-2">
                        <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">累计已坚持打卡</div>
                        <div className="text-xs font-black text-emerald-600 flex items-center gap-1">
                          <span>{task.recurrenceCompletedCount || 0} 次</span>
                          <span className="text-[10px] text-neutral-400 font-normal">(历次周期总成)</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">计划开始日期</div>
                        <div className="text-xs font-semibold text-neutral-850">{task.startDate || '未限定开始时间'}</div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">计划截止时刻 (Deadline)</div>
                        <div className="text-xs font-bold text-rose-600">{task.deadline || '未限定截止时间'}</div>
                      </div>
                    </>
                  )}
                </div>

                {/* Additional Description */}
                {task.description && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-extrabold text-neutral-900 border-l-2 border-neutral-900 pl-2 uppercase tracking-wide">
                      事项详细备注与策略
                    </h4>
                    <div className="bg-neutral-50/50 rounded-xl p-4 text-xs text-neutral-600 whitespace-pre-wrap leading-relaxed border border-neutral-100">
                      {task.description}
                    </div>
                  </div>
                )}

                {/* Substep Breakdown steps checklist */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-neutral-900 border-l-2 border-neutral-900 pl-2 uppercase tracking-wide">
                      细节步骤拆解明细表
                    </h4>
                    <span className="text-[10px] font-bold text-neutral-500 font-mono">
                      已达标: {task.subSteps?.filter(s => s.completed).length || 0} / {task.subSteps?.length || 0}
                    </span>
                  </div>

                  {task.subSteps && task.subSteps.length > 0 ? (
                    <div className="space-y-2">
                      {/* Live visual A4 scale progress bar */}
                      <div className="w-full bg-neutral-150 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-neutral-900 h-full rounded-full transition-all duration-300"
                          style={{ 
                            width: `${Math.round(
                              (task.subSteps.filter(s => s.completed).length / task.subSteps.length) * 100
                            )}%` 
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5 mt-2">
                        {task.subSteps.map((step, idx) => (
                          <div 
                            key={step.id}
                            className="flex items-start gap-2.5 p-2 bg-neutral-100/50 rounded-lg border border-neutral-200/40"
                          >
                            <span className="text-[10px] font-mono font-bold text-neutral-400 mt-0.5">
                              {(idx + 1).toString().padStart(2, '0')}.
                            </span>
                            <div className="flex items-center space-x-1.5 mt-0.5">
                              <span className={`w-3.5 h-3.5 inline-flex items-center justify-center border rounded text-[8px] leading-none ${
                                step.completed 
                                  ? 'bg-neutral-900 border-neutral-900 text-white font-black' 
                                  : 'border-neutral-400 bg-white text-transparent'
                              }`}>
                                ✓
                              </span>
                            </div>
                            <span className={`text-xs text-neutral-700 font-semibold leading-normal ${
                              step.completed ? 'line-through text-neutral-400' : ''
                            }`}>
                              {step.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 border-2 border-dashed border-neutral-200/80 rounded-xl text-neutral-400 text-xs">
                      该主项无原子化微动作节点拆解。
                    </div>
                  )}
                </div>

                {/* Legal Signatures block info */}
                <div className="pt-16 border-t border-neutral-200 text-center space-y-1 mt-12 shrink-0">
                  <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest leading-none">
                    © 双越日程效率协作面板 · 事项多维统筹归档卷宗
                  </p>
                  <p className="text-[8.5px] font-medium text-neutral-400 font-mono">
                    EXPORT DATE: 2026-05-25 • CERTIFIED WORKFLOW ENGINE
                  </p>
                </div>

              </div>
            )}

            {/* RENDER CASE 2: Multi-task Report/Analytics */}
            {mode === 'report' && (
              <div className="space-y-6">
                
                {/* Title Corporate Header band */}
                <div className="border-b-4 border-neutral-900 pb-4">
                  <div className="flex justify-between items-end">
                    <div>
                      <h1 className="text-2xl font-black text-neutral-900 tracking-tight">双越日程 · 核心事项规划与统筹分析报告</h1>
                      <p className="text-xs text-neutral-500 font-medium">全局执行状态追踪、计划属性隔离及逾期高警项分布明细表</p>
                    </div>
                    <div className="text-right text-[10.5px] font-mono text-neutral-400 font-bold shrink-0">
                      <div>基准分析核算日: 2026-05-25</div>
                      <div className="text-[9px] uppercase tracking-wider text-rose-500 mt-0.5">INTERNAL METRIC SUITE</div>
                    </div>
                  </div>
                </div>

                {/* Smart Stats Summary Scorecard widgets */}
                <div>
                  <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2 font-mono">智库核心指标看板</h4>
                  <div className="grid grid-cols-4 gap-3">
                    <div className="border border-neutral-200 rounded-xl p-3 bg-neutral-50 text-center">
                      <div className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider">达成归档率</div>
                      <div className="text-lg font-black text-emerald-600 mt-1">
                        {tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'completed').length / tasks.length) * 100) : 0}%
                      </div>
                      <div className="text-[8px] text-neutral-400 font-medium whitespace-nowrap mt-0.5">
                        完成: {tasks.filter(t => t.status === 'completed').length}/{tasks.length}
                      </div>
                    </div>
                    <div className="border border-neutral-200 rounded-xl p-3 bg-neutral-50 text-center">
                      <div className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider">正在推进项</div>
                      <div className="text-lg font-black text-blue-600 mt-1">
                        {tasks.filter(t => t.status === 'active').length}
                      </div>
                      <div className="text-[8px] text-neutral-400 font-medium mt-0.5">活跃执行状态</div>
                    </div>
                    <div className="border border-neutral-200 rounded-xl p-3 bg-neutral-50 text-center">
                      <div className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider">时效逾期数</div>
                      <div className="text-lg font-black text-rose-600 mt-1">
                        {tasks.filter(t => t.status === 'active' && t.deadline && t.deadline < '2026-05-25').length}
                      </div>
                      <div className="text-[8px] text-neutral-400 font-medium mt-0.5">需立刻极限警惕</div>
                    </div>
                    <div className="border border-neutral-200 rounded-xl p-3 bg-neutral-50 text-center">
                      <div className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider">习惯打卡总和</div>
                      <div className="text-lg font-black text-amber-600 mt-1">
                        {tasks.filter(t => t.taskType === 'recurring').reduce((acc, current) => acc + (current.recurrenceCompletedCount || 0), 0)} 次
                      </div>
                      <div className="text-[8px] text-neutral-400 font-medium mt-0.5">习惯坚持数值</div>
                    </div>
                  </div>
                </div>

                {/* Breakdown List Table */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-black text-neutral-900 border-l-2 border-neutral-900 pl-2 uppercase tracking-wide">
                      分级事项执行档案分布
                    </h4>
                    <span className="text-[10px] font-bold text-neutral-400 font-mono">ITEMS COUNT: {tasks.length}</span>
                  </div>

                  <div className="border border-neutral-200 rounded-xl overflow-hidden shadow-3xs">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-neutral-50 border-b border-rose-100 text-[10px] font-black uppercase text-neutral-500">
                          <th className="p-3">事件层级</th>
                          <th className="p-3">类别大类</th>
                          <th className="p-3">事件主题及微拆解进度</th>
                          <th className="p-3">安排周期 / 履约时限</th>
                          <th className="p-3 text-center">管理状态</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tasks.map((task) => {
                          const isComp = task.status === 'completed';
                          const subTotal = task.subSteps?.length || 0;
                          const subDone = task.subSteps?.filter(s => s.completed).length || 0;

                          return (
                            <tr key={task.id} className="border-b border-neutral-100 hover:bg-neutral-50/40">
                              <td className="p-3 whitespace-nowrap">
                                <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${
                                  task.priority === 'P0' ? 'bg-red-500' :
                                  task.priority === 'P1' ? 'bg-amber-500' :
                                  task.priority === 'P2' ? 'bg-yellow-400' : 'bg-neutral-400'
                                }`} />
                                <span className="font-extrabold uppercase">{task.priority}</span>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                  task.taskType === 'recurring' 
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-150' 
                                    : 'bg-sky-50 text-sky-800 border border-sky-150'
                                }`}>
                                  {task.taskType === 'recurring' ? '🔁 周期重复' : '📅 阶段单次'}
                                </span>
                              </td>
                              <td className="p-3">
                                <div className={`font-bold text-neutral-850 ${isComp ? 'line-through text-neutral-400' : ''}`}>
                                  {task.title}
                                </div>
                                {subTotal > 0 && (
                                  <div className="text-[10px] text-neutral-400 font-bold mt-1">
                                    📂 拆目完成: {subDone}/{subTotal} ({Math.round((subDone/subTotal)*100)}%)
                                  </div>
                                )}
                              </td>
                              <td className="p-3 font-mono font-bold text-neutral-700">
                                {task.taskType === 'recurring' 
                                  ? `按${task.recurrenceInterval === 'daily' ? '天' : task.recurrenceInterval === 'weekly' ? '周' : '月'} | ${task.eventTime}`
                                  : (task.deadline ? `截止: ${task.deadline}` : '长期计划') 
                                }
                              </td>
                              <td className="p-3 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                  isComp 
                                    ? 'bg-neutral-100 text-neutral-400' 
                                    : 'bg-amber-50 text-amber-700 animate-pulse-subtle'
                                }`}>
                                  {isComp ? '归档已结' : '积极执行'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Footer signing Block */}
                <div className="pt-20 border-t border-neutral-200 text-center space-y-1 mt-12 shrink-0">
                  <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest leading-none">
                    © 双越日程效率协作面板 · 事项多维统筹分析统计报告组卷
                  </p>
                  <p className="text-[8.5px] font-medium text-neutral-400 font-mono">
                    GENERATED ON HOST INTERFACE • OPERATIONAL EFFICIENCY PLATFORM v2.5
                  </p>
                </div>

              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
