import React from 'react';
import { Priority } from '../types';
import { Flame } from 'lucide-react';

export type PriorityFilterType = 'all' | Priority;

interface PriorityFilterProps {
  selectedPriority: PriorityFilterType;
  onChangePriority: (priority: PriorityFilterType) => void;
  counts: Record<PriorityFilterType, number>;
}

export default function PriorityFilter({
  selectedPriority,
  onChangePriority,
  counts
}: PriorityFilterProps) {
  // Config styles and labels for each priority button
  const filters: { value: PriorityFilterType; label: string; activeClass: string; inactiveClass: string }[] = [
    {
      value: 'all',
      label: '全部待办',
      activeClass: 'bg-neutral-900 text-white shadow-sm ring-1 ring-neutral-800',
      inactiveClass: 'bg-white text-neutral-600 hover:text-neutral-900 border-neutral-200 hover:bg-neutral-50'
    },
    {
      value: 'P0',
      label: 'P0 紧急',
      activeClass: 'bg-rose-600 text-white shadow-xs ring-1 ring-rose-500',
      inactiveClass: 'bg-rose-50/50 text-rose-700 border-rose-200/60 hover:bg-rose-100 hover:text-rose-800'
    },
    {
      value: 'P1',
      label: 'P1 重要',
      activeClass: 'bg-amber-500 text-white shadow-xs ring-1 ring-amber-400',
      inactiveClass: 'bg-amber-50/50 text-amber-700 border-amber-200/60 hover:bg-amber-100 hover:text-amber-800'
    },
    {
      value: 'P2',
      label: 'P2 次要',
      activeClass: 'bg-yellow-500 text-white shadow-xs ring-1 ring-yellow-400',
      inactiveClass: 'bg-yellow-50/50 text-yellow-800 border-yellow-200/60 hover:bg-yellow-100 hover:text-yellow-955'
    },
    {
      value: 'P3',
      label: 'P3 日常',
      activeClass: 'bg-neutral-500 text-white shadow-xs ring-1 ring-neutral-400',
      inactiveClass: 'bg-neutral-100/60 text-neutral-600 border-neutral-200/60 hover:bg-neutral-200/50 hover:text-neutral-800'
    }
  ];

  return (
    <div className="flex flex-col space-y-2" id="priority-filter-section-wrapper">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
          <span className="bg-neutral-200 text-neutral-600 text-[9px] w-4.5 h-4.5 rounded-full inline-flex items-center justify-center font-bold">2</span>
          第二步：按优先级筛选任务：
        </span>
      </div>
      <div 
        className="flex flex-wrap gap-2.5 items-center" 
        id="priority-filter-button-row"
      >
        {filters.map((filter) => {
          const isActive = selectedPriority === filter.value;
          const count = counts[filter.value] || 0;

          return (
            <button
              key={filter.value}
              onClick={() => onChangePriority(filter.value)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight border transition-all duration-150 cursor-pointer ${
                isActive ? filter.activeClass : filter.inactiveClass
              }`}
              id={`filter-btn-${filter.value}`}
            >
              <span>{filter.label}</span>
              <span 
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${
                  isActive 
                    ? 'bg-white/20 text-white' 
                    : 'bg-neutral-200 text-neutral-700'
                }`}
                id={`filter-count-${filter.value}`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
