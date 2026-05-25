import React from 'react';
import { Plus, Sparkles } from 'lucide-react';

interface InputSectionProps {
  onOpenCreate: () => void;
}

export default function InputSection({ onOpenCreate }: InputSectionProps) {
  return (
    <div 
      onClick={onOpenCreate}
      className="bg-white hover:bg-neutral-50/50 p-4.5 rounded-2xl border border-neutral-100/95 shadow-md shadow-neutral-100/40 flex items-center justify-between gap-4 cursor-pointer group transition-all duration-200 select-none hover:border-neutral-200 active:scale-[0.99]"
      id="quick-add-launcher-trigger"
      title="点击配置详情并开启全新任务"
    >
      <div className="flex items-center space-x-3.5 min-w-0 flex-1">
        <span className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0 group-hover:scale-105 duration-200 transition-transform shadow-xs">
          <Plus className="w-5 h-5 group-hover:rotate-90 duration-200" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-bold text-neutral-800 tracking-tight flex items-center gap-1.5 leading-none">
            <span>开启全新任务待办...</span>
            <span className="text-[9px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded-md border border-amber-200/40 flex items-center gap-0.5">
              <Sparkles className="w-2.5 h-2.5 animate-pulse-subtle" />
              AI 智能辅助
            </span>
          </h3>
          <p className="text-[11px] text-neutral-400 mt-1 leading-none font-medium truncate">
            点击直接配置任务名称、具体截止时间、自定义优先级及AI步骤一键拆解
          </p>
        </div>
      </div>

      <div className="shrink-0">
        <span className="inline-flex items-center justify-center px-4 py-2 bg-neutral-900 border border-neutral-800 text-white hover:bg-neutral-950 font-bold tracking-tight rounded-xl text-xs shadow-xs transition-colors duration-100">
          新建任务
        </span>
      </div>
    </div>
  );
}
