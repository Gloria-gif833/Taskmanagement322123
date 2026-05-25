import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function SearchBar({ value, onChange, placeholder = "输入关键词搜索任务标题..." }: SearchBarProps) {
  return (
    <div className="relative w-full" id="search-bar-wrapper">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
        <Search className="w-4 h-4" />
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-9 py-2.5 bg-neutral-50 hover:bg-neutral-100/50 focus:bg-white text-xs font-medium text-neutral-800 placeholder-neutral-400 border border-neutral-200 focus:border-neutral-900 rounded-xl outline-hidden focus:ring-2 focus:ring-neutral-100 transition-all duration-150 shadow-inner"
        id="board-search-input"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-600 transition-colors cursor-pointer"
          title="清空搜索内容"
          id="clear-search-btn"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
