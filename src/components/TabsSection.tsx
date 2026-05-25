import React from 'react';

type TabType = 'active' | 'completed';

interface TabsSectionProps {
  currentTab: TabType;
  onChangeTab: (tab: TabType) => void;
  activeCount: number;
  completedCount: number;
}

export default function TabsSection({
  currentTab,
  onChangeTab,
  activeCount,
  completedCount
}: TabsSectionProps) {
  return (
    <div className="flex bg-neutral-100 p-1 rounded-xl w-fit" id="status-tabs-container">
      {/* Active tab */}
      <button
        onClick={() => onChangeTab('active')}
        className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold tracking-tight transition-all cursor-pointer ${
          currentTab === 'active'
            ? 'bg-white text-neutral-800 shadow-sm'
            : 'text-neutral-500 hover:text-neutral-700'
        }`}
        id="tab-active-btn"
      >
        <span>进行中</span>
        <span 
          className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-medium transition-all ${
            currentTab === 'active'
              ? 'bg-neutral-800 text-white'
              : 'bg-neutral-200 text-neutral-600'
          }`}
          id="active-count-badge"
        >
          {activeCount}
        </span>
      </button>

      {/* Completed tab */}
      <button
        onClick={() => onChangeTab('completed')}
        className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold tracking-tight transition-all cursor-pointer ${
          currentTab === 'completed'
            ? 'bg-white text-neutral-800 shadow-sm'
            : 'text-neutral-500 hover:text-neutral-700'
        }`}
        id="tab-completed-btn"
      >
        <span>已完成</span>
        <span 
          className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-medium transition-all ${
            currentTab === 'completed'
              ? 'bg-green-600 text-white'
              : 'bg-neutral-200 text-neutral-600'
          }`}
          id="completed-count-badge"
        >
          {completedCount}
        </span>
      </button>
    </div>
  );
}
