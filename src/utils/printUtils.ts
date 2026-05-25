import { Task } from '../types';

/**
 * Utility functions for browser native printing which converts task views to clean formatted PDF/paper layouts.
 * Uses a temp iframe block to avoid affecting the user's active viewport state, scrollbars, or styling.
 */

// Format timestamp to localized date/time
function formatDate(timestamp?: string | number): string {
  if (!timestamp) return '未设定';
  if (typeof timestamp === 'string') {
    return timestamp;
  }
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Prints the detailed summary card of a single Task
 */
export function printSingleTask(task: Task) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (!doc) return;

  const isCompleted = task.status === 'completed';
  const totalSteps = task.subSteps?.length || 0;
  const completedSteps = task.subSteps?.filter(s => s.completed).length || 0;
  const progressPercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  // Render high-polish HTML
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
      <meta charset="utf-8">
      <title>任务档案 - ${task.title}</title>
      <style>
        @page {
          size: A4;
          margin: 20mm;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
          color: #1f2937;
          background-color: #ffffff;
          line-height: 1.6;
          margin: 0;
          padding: 0;
          font-size: 14.5px;
        }
        .container {
          max-width: 100%;
        }
        .header {
          border-bottom: 2px solid #e5e7eb;
          padding-bottom: 16px;
          margin-bottom: 24px;
        }
        .header-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .system-title {
          font-size: 11px;
          color: #9ca3af;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          font-weight: 700;
        }
        .title {
          font-size: 24px;
          font-weight: 800;
          color: #111827;
          margin: 8px 0 0 0;
          line-height: 1.35;
        }
        .badge-list {
          display: flex;
          gap: 8px;
          margin-top: 12px;
        }
        .badge {
          display: inline-flex;
          align-items: center;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 11.5px;
          font-weight: 700;
          border-width: 1px;
          border-style: solid;
        }
        .badge-P0 { background-color: #ffe4e6; color: #b91c1c; border-color: #fecdd3; }
        .badge-P1 { background-color: #fef3c7; color: #b45309; border-color: #fde68a; }
        .badge-P2 { background-color: #fef9c3; color: #a16207; border-color: #fef08a; }
        .badge-P3 { background-color: #f3f4f6; color: #4b5563; border-color: #e5e7eb; }
        
        .badge-type-single { background-color: #f0f9ff; color: #0369a1; border-color: #bae6fd; }
        .badge-type-recurring { background-color: #ecfdf5; color: #047857; border-color: #a7f3d0; }
        .badge-status { background-color: #f9fafb; color: #374151; border-color: #e5e7eb; }
        .badge-status.completed { background-color: #ecfdf5; color: #047857; border-color: #a7f3d0; }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
          background-color: #fafafa;
          padding: 16px;
          border-radius: 12px;
          border: 1px solid #f3f4f6;
          margin-bottom: 24px;
        }
        .form-item {
          display: flex;
          flex-direction: column;
        }
        .form-label {
          font-size: 11px;
          color: #9ca3af;
          font-weight: 700;
          text-transform: uppercase;
          margin-bottom: 4px;
        }
        .form-value {
          font-size: 13.5px;
          color: #374151;
          font-weight: 600;
        }
        .section-title {
          font-size: 15px;
          font-weight: 700;
          color: #111827;
          border-left: 3.5px solid #111827;
          padding-left: 10px;
          margin: 28px 0 12px 0;
        }
        .description-box {
          background-color: #fdfdfd;
          padding: 14px 18px;
          border-radius: 8px;
          font-size: 13.5px;
          color: #4b5563;
          border-left: 4px solid #d1d5db;
          white-space: pre-wrap;
          margin-bottom: 24px;
        }
        .progress-bar-container {
          background-color: #e5e7eb;
          height: 8px;
          border-radius: 9999px;
          overflow: hidden;
          margin-bottom: 12px;
        }
        .progress-bar-fill {
          background-color: #111827;
          height: 100%;
          border-radius: 9999px;
          transition: width 0.3s;
        }
        .progress-info {
          display: flex;
          justify-content: space-between;
          font-size: 12px;
          font-weight: bold;
          color: #6b7280;
          margin-bottom: 16px;
        }
        .steps-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin: 12px 0 0 0;
          padding: 0;
          list-style: none;
        }
        .step-item {
          display: flex;
          align-items: flex-start;
          padding: 11px 16px;
          background-color: #fafafa;
          border: 1px solid #f3f4f6;
          border-radius: 8px;
        }
        .checkbox-box {
          width: 15px;
          height: 15px;
          border: 1.5px solid #9ca3af;
          border-radius: 3px;
          margin-right: 12px;
          margin-top: 3.5px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .checkbox-box.checked {
          background-color: #111827;
          border-color: #111827;
        }
        .checkbox-box.checked::after {
          content: "✔";
          color: #ffffff;
          font-size: 10px;
          font-weight: bold;
        }
        .step-text {
          font-size: 13px;
          color: #374151;
          font-weight: 550;
        }
        .step-text.completed {
          text-decoration: line-through;
          color: #9ca3af;
        }
        .footer {
          margin-top: 60px;
          border-top: 1px solid #e5e7eb;
          padding-top: 16px;
          text-align: center;
          font-size: 11px;
          color: #9ca3af;
          font-weight: 500;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- Header with main status -->
        <div class="header">
          <div class="header-top">
            <span class="system-title">双越日程 · 核心个人事项归档</span>
            <span style="font-size: 11px; color: #9ca3af; font-family: monospace;">UUID: ${task.id.slice(0,8)}</span>
          </div>
          <h1 class="title">${task.title}</h1>
          
          <div class="badge-list">
            <span class="badge badge-${task.priority}">
              ${task.priority === 'P0' ? 'P0 紧急避险' : task.priority === 'P1' ? 'P1 重要部署' : task.priority === 'P2' ? 'P2 次要待办' : 'P3 日常琐事'}
            </span>
            <span class="badge ${task.taskType === 'recurring' ? 'badge-type-recurring' : 'badge-type-single'}">
              ${task.taskType === 'recurring' ? '🔁 周期重复任务' : '📅 阶段单次任务'}
            </span>
            <span class="badge badge-status ${isCompleted ? 'completed' : ''}">
              ${isCompleted ? '已完成 ✔' : '进行中 ⏳'}
            </span>
          </div>
        </div>

        <!-- Meta Grid Information -->
        <div class="form-grid">
          <div class="form-item">
            <span class="form-label">创建时间</span>
            <span class="form-value">${formatDate(task.createdAt)}</span>
          </div>
          <div class="form-item">
            <span class="form-label">当前运行状态</span>
            <span class="form-value">${isCompleted ? '任务圆满达成' : '正积极推进中'}</span>
          </div>
          
          ${task.taskType === 'recurring' ? `
            <div class="form-item">
              <span class="form-label">周期频次及频度</span>
              <span class="form-value">
                ${task.recurrenceInterval === 'daily' ? '每日循环重复' : task.recurrenceInterval === 'weekly' ? '每周多节点循环' : task.recurrenceInterval === 'monthly' ? '每月定期打卡' : '年度定期'}
              </span>
            </div>
            <div class="form-item">
              <span class="form-label">打卡时间及提醒</span>
              <span class="form-value">进行：${task.eventTime || '09:00'} (提醒: ${task.reminderTime || '08:30'})</span>
            </div>
            <div class="form-item">
              <span class="form-label">累计坚持打卡</span>
              <span class="form-value" style="color: #047857;">${task.recurrenceCompletedCount || 0} 次</span>
            </div>
          ` : `
            <div class="form-item">
              <span class="form-label">计划开始时间</span>
              <span class="form-value">${task.startDate || '未限定开始时间'}</span>
            </div>
            <div class="form-item">
              <span class="form-label">计划截止节点(Deadline)</span>
              <span class="form-value" style="${task.deadline ? 'color: #b91c1c;' : ''}">${task.deadline || '未限定截止时间'}</span>
            </div>
          `}
        </div>

        <!-- Block 2: Description Detail -->
        ${task.description ? `
          <div class="section-title">任务补充与详细说明</div>
          <div class="description-box">${task.description}</div>
        ` : ''}

        <!-- Block 3: Sub-steps Breakdown progress -->
        <div class="section-title">步骤细节拆解进度 (${completedSteps}/${totalSteps})</div>
        
        ${totalSteps > 0 ? `
          <div class="progress-bar-container">
            <div class="progress-bar-fill" style="width: ${progressPercent}%;"></div>
          </div>
          <div class="progress-info">
            <span>拆解完成度评分</span>
            <span>${progressPercent}%</span>
          </div>

          <ul class="steps-list">
            ${task.subSteps.map(step => `
              <li class="step-item">
                <div class="checkbox-box ${step.completed ? 'checked' : ''}"></div>
                <span class="step-text ${step.completed ? 'completed' : ''}">${step.title}</span>
              </li>
            `).join('')}
          </ul>
        ` : `
          <div style="padding: 24px; border: 1px dashed #d1d5db; border-radius: 12px; text-align: center; color: #9ca3af; font-size: 13px;">
            此任务主卡片尚无底层子网格微动作拆解。
          </div>
        `}

        <!-- Footer -->
        <div class="footer">
          <p>© 2026 双越日程效率协作面板 · 任务执行档案清单归卷</p>
          <p style="font-size: 9px; margin-top: 4px;">由浏览器虚拟 PDF 系统本地渲染编译生成</p>
        </div>
      </div>
    </body>
    </html>
  `;

  doc.open();
  doc.write(htmlContent);
  doc.close();

  // Print after short delay for dom parsing
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    // Safely remove the child node in the next loop segment
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1000);
  }, 350);
}

/**
 * Prints a complete formatted report of all tasks (active, completed, overdue, priority distributions)
 */
export function printAnalysisReport(tasks: Task[]) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (!doc) return;

  const TODAY_STR = '2026-05-25';
  
  // Calculate analytics metric ratios
  const totalCount = tasks.length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const activeCount = tasks.filter(t => t.status === 'active').length;
  const overdueCount = tasks.filter(t => t.status === 'active' && t.deadline && t.deadline < TODAY_STR).length;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const p0Tasks = tasks.filter(t => t.priority === 'P0');
  const p1Tasks = tasks.filter(t => t.priority === 'P1');
  const p2Tasks = tasks.filter(t => t.priority === 'P2');
  const p3Tasks = tasks.filter(t => t.priority === 'P3');

  const singleTasks = tasks.filter(t => (t.taskType || 'single') === 'single');
  const recurringTasks = tasks.filter(t => t.taskType === 'recurring');

  // Produce high quality styling for executive printing report
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
      <meta charset="utf-8">
      <title>双越日程 - 规划与统计分析报告</title>
      <style>
        @page {
          size: A4;
          margin: 15mm;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
          color: #1f2937;
          background-color: #ffffff;
          line-height: 1.5;
          margin: 0;
          padding: 0;
          font-size: 13.5px;
        }
        .container {
          max-width: 100%;
        }
        .header {
          border-bottom: 25px solid #111827; /* thick corporate slate accent band */
          padding-bottom: 15px;
          margin-bottom: 24px;
        }
        .report-header-wrapper {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-top: 10px;
        }
        .main-title {
          font-size: 22px;
          font-weight: 800;
          color: #111827;
          margin: 0;
          letter-spacing: -0.02em;
        }
        .subtitle {
          font-size: 12px;
          color: #4b5563;
          margin: 4px 0 0 0;
          font-weight: 500;
        }
        .meta-timestamp {
          font-size: 10.5px;
          color: #6b7280;
          text-align: right;
          font-weight: bold;
        }
        
        .section-title {
          font-size: 14px;
          font-weight: 800;
          color: #111827;
          border-left: 4px solid #111827;
          padding-left: 8px;
          margin: 24px 0 12px 0;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        /* Statistical Grid Cards */
        .grid-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 20px;
        }
        .stat-card {
          padding: 12px;
          background-color: #fafafa;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          text-align: center;
        }
        .stat-label {
          font-size: 10px;
          color: #6b7280;
          font-weight: bold;
          text-transform: uppercase;
        }
        .stat-num {
          font-size: 20px;
          font-weight: 900;
          color: #111827;
          margin: 4px 0;
        }
        .stat-extra {
          font-size: 9.5px;
          color: #9ca3af;
        }

        /* Custom Table formatting for Task listings */
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          font-size: 12.5px;
        }
        th {
          background-color: #f3f4f6;
          color: #374151;
          font-weight: 700;
          text-align: left;
          padding: 10px;
          border-bottom: 1.5px solid #d1d5db;
        }
        td {
          padding: 10px;
          border-bottom: 1px solid #e5e7eb;
          vertical-align: middle;
        }
        tr:nth-child(even) {
          background-color: #fafafa;
        }

        .priority-dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 9999px;
          margin-right: 6px;
        }
        .dot-P0 { background-color: #f43f5e; }
        .dot-P1 { background-color: #f59e0b; }
        .dot-P2 { background-color: #eab308; }
        .dot-P3 { background-color: #a3a3a3; }

        .p-text {
          font-weight: 700;
          font-size: 11.5px;
        }
        .p-text-P0 { color: #be123c; }
        .p-text-P1 { color: #b45309; }
        .p-text-P2 { color: #a16207; }
        .p-text-P3 { color: #4b5563; }

        .type-badge {
          display: inline-block;
          padding: 1px 6px;
          font-size: 10px;
          font-weight: bold;
          border-radius: 4px;
        }
        .tb-single { background-color: #e0f2fe; color: #0369a1; }
        .tb-recurring { background-color: #d1fae5; color: #047857; }

        .status-badge {
          display: inline-block;
          padding: 1px 6px;
          font-size: 10px;
          font-weight: bold;
          border-radius: 4px;
        }
        .sb-active { background-color: #fef3c7; color: #b45309; }
        .sb-completed { background-color: #d1fae5; color: #047857; }

        .footer {
          margin-top: 50px;
          border-top: 1px solid #e5e7eb;
          padding-top: 15px;
          text-align: center;
          font-size: 11px;
          color: #9ca3af;
        }
        
        .substeps-count {
          font-size: 11px;
          color: #6b7280;
          font-weight: bold;
        }

        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          tr {
            page-break-inside: avoid;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        
        <!-- Header -->
        <div class="header">
          <div class="report-header-wrapper">
            <div>
              <h1 class="main-title">双越日程 · 事项规划与全量统计报告</h1>
              <p class="subtitle">全景计划追踪、阶段周期大类分布及逾期项目隔离明细表</p>
            </div>
            <div class="meta-timestamp">
              <div>导出基准核算日: 2026-05-25</div>
              <div style="font-size: 9.5px; font-weight: normal; margin-top: 2px;">双越日程本地渲染内核</div>
            </div>
          </div>
        </div>

        <!-- 1. General Metrics -->
        <div class="section-title">核心达成智库指标</div>
        <div class="grid-stats">
          <div class="stat-card">
            <div class="stat-label">总体健康达成率</div>
            <div class="stat-num" style="color: #047857;">${completionRate}%</div>
            <div class="stat-extra">已实现：${completedCount}/${totalCount}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">进行中任务</div>
            <div class="stat-num" style="color: #1d4ed8;">${activeCount}</div>
            <div class="stat-extra">看板推进活跃态</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">时限逾期紧迫项</div>
            <div class="stat-num" style="color: ${overdueCount > 0 ? '#b91c1c' : '#111827'};">${overdueCount}</div>
            <div class="stat-extra">${overdueCount > 0 ? '⚠️ 需要极限专注' : '运行状态稳健'}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">周期习惯性频次</div>
            <div class="stat-num" style="color: #047857;">${recurringTasks.length}</div>
            <div class="stat-extra">循环打卡：${recurringTasks.reduce((acc, t) => acc + (t.recurrenceCompletedCount || 0), 0)} 次</div>
          </div>
        </div>

        <!-- 2. Priority Distribution Details -->
        <div class="section-title">分级响应待控明细 (优先级递减排序)</div>
        <table>
          <thead>
            <tr>
              <th style="width: 14%;">响应级别</th>
              <th style="width: 15%;">分类属性</th>
              <th>事项标题 & 拆目子项进度</th>
              <th style="width: 24%;">周期属性/履约时限</th>
              <th style="width: 12%; text-align: center;">进度状态</th>
            </tr>
          </thead>
          <tbody>
            ${[...p0Tasks, ...p1Tasks, ...p2Tasks, ...p3Tasks].map(task => {
              const isComp = task.status === 'completed';
              const sTotal = task.subSteps?.length || 0;
              const sDone = task.subSteps?.filter(s => s.completed).length || 0;
              
              let limitText = '-';
              if (task.taskType === 'recurring') {
                limitText = `🔁 按${task.recurrenceInterval === 'daily' ? '天' : task.recurrenceInterval === 'weekly' ? '周' : '月'} 履约 | ${task.eventTime || '未定'}`;
              } else if (task.deadline) {
                limitText = `📅 截止 ${task.deadline}`;
              }

              return `
                <tr>
                  <td>
                    <span class="priority-dot dot-${task.priority}"></span>
                    <span class="p-text p-text-${task.priority}">${task.priority}级别</span>
                  </td>
                  <td>
                    <span class="type-badge ${task.taskType === 'recurring' ? 'tb-recurring' : 'tb-single'}">
                      ${task.taskType === 'recurring' ? '🔁 周期重复' : '📅 阶段单次'}
                    </span>
                  </td>
                  <td>
                    <div style="font-weight: bold; color: #111827; ${isComp ? 'text-decoration: line-through; color: #9ca3af;' : ''}">${task.title}</div>
                    ${sTotal > 0 ? `
                      <div class="substeps-count" style="margin-top: 4px;">📂 拆解进度：${sDone}/${sTotal} (${Math.round((sDone/sTotal)*100)}%)</div>
                    ` : ''}
                    ${task.description ? `<div style="font-size: 10.5px; color: #6b7280; padding-top: 4px; font-style: italic;">"${task.description.length > 45 ? task.description.slice(0, 45) + '...' : task.description}"</div>` : ''}
                  </td>
                  <td>
                    <div style="font-size: 11.5px; font-family: monospace; color: #374151;">${limitText}</div>
                  </td>
                  <td style="text-align: center;">
                    <span class="status-badge ${isComp ? 'sb-completed' : 'sb-active'}">
                      ${isComp ? '归档已结' : '积极执行'}
                    </span>
                  </td>
                </tr>
              `;
            }).join('')}
            ${totalCount === 0 ? `
              <tr>
                <td colspan="5" style="text-align: center; padding: 30px; color: #9ca3af; font-style: italic;">
                  当前无任何任务事项加入规划系统
                </td>
              </tr>
            ` : ''}
          </tbody>
        </table>

        <!-- Footer -->
        <div class="footer">
          <p>© 2026 双越日程效率协作面板 · 事项多维统筹分析报告卷宗</p>
          <p style="font-size: 9px; margin-top: 4px;">此数据由双越数据引擎系统直接编译输出 A4 规整报告</p>
        </div>
      </div>
    </body>
    </html>
  `;

  doc.open();
  doc.write(htmlContent);
  doc.close();

  // Print with target frame autofocus
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1000);
  }, 350);
}
