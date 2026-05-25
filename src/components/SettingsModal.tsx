import React, { useState, useEffect } from 'react';
import { X, Database, Sparkles, Check, AlertCircle, Info } from 'lucide-react';
import { isSupabaseConfigured } from '../services/supabaseService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [useLocalMock, setUseLocalMock] = useState(true);

  // Load from local storage or environment
  useEffect(() => {
    const savedGeminiKey = localStorage.getItem('user_gemini_key') || '';
    setGeminiKey(savedGeminiKey);
    
    // Check initial variables
    const hasSupa = isSupabaseConfigured();
    setUseLocalMock(!hasSupa);
    setSupabaseUrl(((import.meta as any).env?.VITE_SUPABASE_URL) || '未配置 (通过 .env 加载)');
    setSupabaseKey(((import.meta as any).env?.VITE_SUPABASE_ANON_KEY) ? '******' : '未配置');
  }, [isOpen]);

  const handleSave = () => {
    if (geminiKey) {
      localStorage.setItem('user_gemini_key', geminiKey);
    } else {
      localStorage.removeItem('user_gemini_key');
    }
    onClose();
  };

  if (!isOpen) return null;

  const isSupaActive = isSupabaseConfigured();

  return (
    <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 transition-all" id="settings-overlay">
      <div 
        className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden border border-neutral-100 flex flex-col"
        id="settings-container"
      >
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-neutral-100 bg-neutral-50/50">
          <div className="flex items-center space-x-2 text-neutral-800">
            <span className="p-1.5 bg-neutral-100 rounded-lg text-neutral-600">
              <Database className="w-5 h-5" />
            </span>
            <span className="font-semibold tracking-tight">高级系统配置 & 外部接入</span>
          </div>
          <button 
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 transition-colors p-1 hover:bg-neutral-100 rounded-lg"
            id="settings-close-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-6 flex-1 overflow-y-auto max-h-[80vh]">
          {/* Section 1: Supabase config */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Database className="w-4 h-4 text-neutral-500" />
              <h3 className="text-sm font-medium text-neutral-700">1. 后端 Supabase 数据库配置</h3>
            </div>
            
            <div className="bg-neutral-50 p-4 rounded-xl space-y-3 text-xs leading-relaxed text-neutral-500 border border-neutral-100">
              <div className="flex items-start space-x-2">
                <Info className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                <div>
                  本看板支持无缝接入 <strong>Supabase</strong> 做云端多端同步。在项目根目录 <strong>.env</strong> 或 <strong>.env.example</strong> 中注入以下名称的环境变量即可激活：
                </div>
              </div>

              <div className="space-y-1 bg-white p-2.5 rounded-lg border border-neutral-200 font-mono text-[11px] text-neutral-600">
                <div>VITE_SUPABASE_URL = "https://your-project.supabase.co"</div>
                <div>VITE_SUPABASE_ANON_KEY = "your-anon-role-key"</div>
              </div>

              <div className="flex items-center space-x-2 mt-2">
                <span className="font-medium text-neutral-600">检测状态:</span>
                {isSupaActive ? (
                  <span className="inline-flex items-center space-x-1 text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full text-[10px] border border-emerald-100">
                    <Check className="w-3 h-3" />
                    <span>已激活 Supabase 驱动</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 text-neutral-500 font-medium bg-neutral-100 px-2 py-0.5 rounded-full text-[10px]">
                    <AlertCircle className="w-3 h-3" />
                    <span>本地 localStorage 模式活跃</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <hr className="border-neutral-100" />

          {/* Section 2: Gemini config */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-violet-500" />
              <h3 className="text-sm font-medium text-neutral-700">2. Google Gemini 大模型接口配置</h3>
            </div>
            
            <div className="space-y-2">
              <label className="block text-xs text-neutral-500 leading-snug">
                可在下方输入您的 <strong>Gemini API Key</strong> 开启 AI 智能步骤拆解功能 (保存在本地浏览器缓存)：
              </label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="AI Studio API Key (如: AIzaSy...)"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white text-neutral-800 border border-neutral-200 rounded-lg placeholder-neutral-400 focus:outline-hidden focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all font-mono"
                  id="gemini-key-input"
                />
              </div>
              <p className="text-[10px] text-neutral-400 leading-relaxed">
                * 若留空，智能拆解步骤组件将使用内置的高拟真<strong>启发式本地AI引擎</strong>。我们贴心地针对写报告、做PPT、编代码等高频场景设计了专业的执行链路分解。
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-100 bg-neutral-50/50 flex justify-end space-x-2">
          <button 
            onClick={onClose}
            className="px-4 py-2 border border-neutral-200 text-neutral-600 rounded-xl text-xs font-medium hover:bg-neutral-100 transition-colors"
            id="settings-cancel-btn"
          >
            取消
          </button>
          <button 
            onClick={handleSave}
            className="px-4 py-2 bg-neutral-800 hover:bg-neutral-900 text-white rounded-xl text-xs font-medium transition-colors shadow-xs"
            id="settings-save-btn"
          >
            保存并应用配置
          </button>
        </div>
      </div>
    </div>
  );
}
