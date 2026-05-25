import React from 'react';

export type TaskTypeFilterType = 'single' | 'recurring';

interface TaskTypeFilterProps {
  selectedType: TaskTypeFilterType;
  onChangeType: (type: TaskTypeFilterType) => void;
  counts: Record<TaskTypeFilterType, number>;
}

export default function TaskTypeFilter({
  selectedType,
  onChangeType,
  counts
}: TaskTypeFilterProps) {
  const typeFilters: { value: TaskTypeFilterType; label: string; icon: string; activeClass: string; inactiveClass: string }[] = [
    {
      value: 'single',
      label: '阶段性单次待办',
      icon: '📅',
      activeClass: 'bg-sky-600 text-white shadow-xs ring-1 ring-sky-500',
      inactiveClass: 'bg-sky-50/50 text-sky-700 border-sky-200/60 hover:bg-sky-100 hover:text-sky-800'
    },
    {
      value: 'recurring',
      label: '周期性重复任务',
      icon: '🔁',
      activeClass: 'bg-emerald-600 text-white shadow-xs ring-1 ring-emerald-500',
      inactiveClass: 'bg-emerald-50/50 text-emerald-700 border-emerald-200/60 hover:bg-emerald-100 hover:text-emerald-800'
    }
  ];

  return (
    <div className="flex flex-col space-y-2" id="task-type-filter-wrapper">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
          <span className="bg-neutral-200 text-neutral-600 text-[9px] w-4.5 h-4.5 rounded-full inline-flex items-center justify-center font-bold">1</span>
          第一步：按大类性质筛选：
        </span>
      </div>
      <div 
        className="flex flex-wrap gap-2.5 items-center" 
        id="task-type-filter-button-row"
      >
        {typeFilters.map((filter) => {
          const isActive = selectedType === filter.value;
          const count = counts[filter.value] || 0;

          return (
            <button
              key={filter.value}
              onClick={() => onChangeType(filter.value)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight border transition-all duration-150 cursor-pointer ${
                isActive ? filter.activeClass : filter.inactiveClass
              }`}
              id={`type-filter-btn-${filter.value}`}
            >
              <span>{filter.icon} {filter.label}</span>
              <span 
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${
                  isActive 
                    ? 'bg-white/20 text-white' 
                    : 'bg-neutral-200 text-neutral-700'
                }`}
                id={`type-filter-count-${filter.value}`}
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
