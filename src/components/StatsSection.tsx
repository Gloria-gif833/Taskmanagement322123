import React, { useMemo } from 'react';
import { Task } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Trophy, CheckCircle, TrendingUp, Calendar } from 'lucide-react';

interface StatsSectionProps {
  tasks: Task[];
}

interface ChartDataItem {
  date: string;       // Format: MM-DD
  count: number;      // Completed task count
  dayName: string;    // E.g. 周一, 周二
}

export default function StatsSection({ tasks }: StatsSectionProps) {
  // Compute chart data for the past 7 days
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const dataList: ChartDataItem[] = [];

    // Create placeholder for the past 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      d.setHours(0, 0, 0, 0);
      
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const dateVal = String(d.getDate()).padStart(2, '0');
      const dateStr = `${month}/${dateVal}`;

      dataList.push({
        date: dateStr,
        count: 0,
        dayName: weekDays[d.getDay()]
      });
    }

    // Populate with real tasks
    tasks.forEach(task => {
      if (task.status === 'completed' && task.completedAt) {
        const completedDate = new Date(task.completedAt);
        completedDate.setHours(0, 0, 0, 0);
        
        // Find if this fits in our 7 days window
        const diffMs = today.getTime() - completedDate.getTime();
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffDays >= 0 && diffDays < 7) {
          // It fits, let's increment the count
          const targetIndex = 6 - diffDays;
          if (dataList[targetIndex]) {
            dataList[targetIndex].count += 1;
          }
        }
      }
    });

    // Compute basic indicators
    const totalCompleted = tasks.filter(t => t.status === 'completed').length;
    
    // Check for today's completed task count
    const todayStr = `${String(today.getMonth() + 1).padStart(2, '0')}/${String(today.getDate()).padStart(2, '0')}`;
    const todayCompletedCount = dataList.find(d => d.date === todayStr)?.count || 0;

    // Total active steps remaining
    const totalActiveCount = tasks.filter(t => t.status === 'active').length;

    return {
      chartData: dataList,
      totalCompleted,
      todayCompletedCount,
      totalActiveCount
    };
  }, [tasks]);

  return (
    <div 
      className="bg-white p-5 md:p-6 rounded-2xl border border-neutral-100/80 shadow-md shadow-neutral-100/50 space-y-5"
      id="analytics-card-dashboard"
    >
      {/* Title & Total Statistics Summary Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
        <div>
          <h3 className="text-sm font-bold text-neutral-800 flex items-center gap-1.5 leading-none">
            <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
            <span>过去 7 天完成效率统计</span>
          </h3>
          <p className="text-[11px] text-neutral-400 mt-1 leading-none font-medium">Completed tasks in the last 7 days</p>
        </div>

        {/* Small Widgets panel */}
        <div className="flex items-center gap-4">
          <div className="text-center sm:text-left">
            <span className="text-[10px] text-neutral-400 block font-medium">累计归档</span>
            <span className="text-base font-bold text-neutral-800 font-mono" id="stats-total-archive">
              {stats.totalCompleted} <span className="text-[10px] text-neutral-400 font-normal">项</span>
            </span>
          </div>
          <div className="w-px h-8 bg-neutral-150" />
          <div className="text-center sm:text-left">
            <span className="text-[10px] text-neutral-400 block font-medium">今日打卡</span>
            <span className="text-base font-bold text-neutral-800 font-mono" id="stats-today-check">
              {stats.todayCompletedCount} <span className="text-[10px] text-neutral-400 font-normal">项</span>
            </span>
          </div>
          <div className="w-px h-8 bg-neutral-150" />
          <div className="text-center sm:text-left">
            <span className="text-[10px] text-neutral-400 block font-medium">待航任务</span>
            <span className="text-base font-bold text-neutral-800 font-mono text-amber-600" id="stats-pending-tasks">
              {stats.totalActiveCount} <span className="text-[10px] text-neutral-400 font-normal">项</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Chart viewport container */}
      <div className="h-44 sm:h-48 w-full relative" id="recharts-completed-canvas">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={stats.chartData}
            margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
          >
            <XAxis 
              dataKey="date" 
              fontSize={10} 
              tickLine={false}
              axisLine={false}
              dy={10}
              tickFormatter={(value, idx) => {
                const item = stats.chartData[idx];
                return item ? `${item.date} (${item.dayName})` : value;
              }}
              stroke="#888888"
            />
            <YAxis 
              allowDecimals={false}
              fontSize={10}
              tickLine={false}
              axisLine={false}
              stroke="#888888"
            />
            <Tooltip
              cursor={{ fill: '#f5f5f5', radius: 8 }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload as ChartDataItem;
                  return (
                    <div className="bg-neutral-900 text-white text-xs px-3 py-2 rounded-lg shadow-xl font-sans border border-neutral-800">
                      <div className="font-semibold text-neutral-300">{data.date} ({data.dayName})</div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        <span>已完结：<strong>{data.count}</strong> 个任务</span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar 
              dataKey="count" 
              radius={[6, 6, 0, 0]}
              barSize={24}
            >
              {stats.chartData.map((entry, index) => {
                const isToday = index === 6;
                return (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.count > 0 ? (isToday ? '#171717' : '#525252') : '#e5e5e5'} 
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
