import { useState, type ReactNode } from 'react';
import {
  BookOpen,
  Bookmark,
  Clock,
  Download,
  Globe2,
  HelpCircle,
  Layers,
  MoreHorizontal,
  RefreshCw,
  Settings,
  WifiOff,
  Wrench,
  X
} from 'lucide-react';
import type { NavTabId } from '../../types';

interface AppShellProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  isOnline: boolean;
  canInstall: boolean;
  needRefresh: boolean;
  offlineReady: boolean;
  onInstall: () => void;
  onApplyUpdate: () => void;
  onDismissOfflineReady: () => void;
  aiConfigured: boolean;
  collectionCount: number;
  children: ReactNode;
}

const DESKTOP_NAV_GROUPS: {
  label: string;
  items: { id: NavTabId; label: string; icon: typeof Layers }[];
}[] = [
  {
    label: '核心创作',
    items: [
      { id: 'workbench', label: '文案工作台', icon: Layers },
      { id: 'toolbox', label: '文案工具箱', icon: Wrench },
      { id: 'history', label: '历史生成', icon: Clock },
      { id: 'collections', label: '我的收藏', icon: Bookmark }
    ]
  },
  {
    label: '知识资产',
    items: [{ id: 'knowledge', label: '策略与词库中心', icon: BookOpen }]
  },
  {
    label: '系统与指引',
    items: [
      { id: 'settings', label: 'API 与引擎设置', icon: Settings },
      { id: 'guide', label: '使用指南', icon: HelpCircle }
    ]
  }
];

export function AppShell({
  activeTab,
  onSelectTab,
  isOnline,
  canInstall,
  needRefresh,
  offlineReady,
  onInstall,
  onApplyUpdate,
  onDismissOfflineReady,
  aiConfigured,
  collectionCount,
  children
}: AppShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  const handleMobileNav = (tab: NavTabId) => {
    onSelectTab(tab);
    setMoreOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white z-30">
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white shrink-0">
            <Globe2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold tracking-tight text-slate-900 truncate">
              Global Copy Studio
            </h1>
            <p className="text-[11px] text-slate-500 truncate">全球化文案裂变工作台</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="主导航">
          {DESKTOP_NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className={`h-4 w-4 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                        {item.label}
                      </span>
                      {item.id === 'collections' && collectionCount > 0 && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                          {collectionCount}
                        </span>
                      )}
                      {item.id === 'settings' && (
                        <span
                          className={`h-2 w-2 rounded-full ${
                            aiConfigured ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                          title={aiConfigured ? '已配置 BYOK AI 接口' : '当前使用本地规则引擎'}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3.5 space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
            <span className="text-slate-500">运行模式</span>
            <span className={`font-medium ${isOnline ? 'text-emerald-700' : 'text-slate-700'}`}>
              {isOnline ? '在线 · 本地优先' : '离线可用'}
            </span>
          </div>
          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="w-full gcs-btn-secondary text-xs py-1.5"
            >
              <Download className="h-3.5 w-3.5 text-brand-600" />
              安装为桌面 PWA 应用
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Mobile Sticky Top Header with iOS Safe Area */}
        <header className="lg:hidden sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 pb-2.5 pt-safe">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white shrink-0">
                <Globe2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">Global Copy Studio</div>
                <div className="text-[11px] text-slate-500 truncate">本地优先 · 跨文化文案工作台</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {canInstall && (
                <button
                  type="button"
                  onClick={onInstall}
                  className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
                >
                  <Download className="h-3 w-3" />
                  安装
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectTab('settings')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${aiConfigured ? 'bg-emerald-500' : 'bg-brand-500'}`}
                />
                {aiConfigured ? 'AI就绪' : '本地引擎'}
              </button>
            </div>
          </div>
        </header>

        {/* System Status Banners: Offline / PWA Update / Offline Ready */}
        {!isOnline && (
          <div className="bg-slate-800 text-white px-4 py-2 text-xs flex items-center justify-center gap-2">
            <WifiOff className="h-3.5 w-3.5 text-brand-300 shrink-0" />
            <span>当前无网络连接：本地规则生成引擎、策略知识库与收藏夹仍可完整离线使用（AI API 需联网）。</span>
          </div>
        )}

        {needRefresh && (
          <div className="bg-brand-600 text-white px-4 py-2 text-xs flex flex-wrap items-center justify-center gap-3">
            <span className="flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" />
              检测到 Global Copy Studio 新版本，刷新即可应用最新策略库与优化。
            </span>
            <button
              type="button"
              onClick={onApplyUpdate}
              className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
            >
              立即更新
            </button>
          </div>
        )}

        {offlineReady && (
          <div className="bg-brand-50 border-b border-brand-100 text-brand-800 px-4 py-1.5 text-xs flex items-center justify-between gap-2">
            <span>离线资源已缓存完成，断网状态下也可正常打开并使用本地规则引擎。</span>
            <button
              type="button"
              onClick={onDismissOfflineReady}
              className="rounded p-0.5 hover:bg-brand-100"
              aria-label="关闭离线就绪提示"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Main Scroll Container */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-mobile-nav lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom 5-Tab Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-sm pb-safe"
        aria-label="移动端底部导航"
      >
        <div className="grid grid-cols-5">
          {[
            { id: 'workbench' as const, label: '工作台', icon: Layers },
            { id: 'toolbox' as const, label: '工具箱', icon: Wrench },
            { id: 'collections' as const, label: '收藏', icon: Bookmark },
            { id: 'knowledge' as const, label: '知识库', icon: BookOpen }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id && !moreOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleMobileNav(item.id)}
                className={`flex flex-col items-center justify-center py-2 text-[11px] font-medium transition-colors ${
                  active ? 'text-brand-600' : 'text-slate-500'
                }`}
              >
                <Icon className="h-5 w-5 mb-0.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center py-2 text-[11px] font-medium transition-colors ${
              moreOpen || ['history', 'settings', 'guide'].includes(activeTab)
                ? 'text-brand-600'
                : 'text-slate-500'
            }`}
          >
            <MoreHorizontal className="h-5 w-5 mb-0.5" />
            <span>更多</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Drawer */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/35 flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl bg-white p-4 pb-safe shadow-2xl space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-sm font-semibold text-slate-900">更多功能与系统设置</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {[
              { id: 'history' as const, label: '历史生成记录', desc: '回顾和恢复以往多市场生成批次', icon: Clock },
              { id: 'settings' as const, label: 'API 与引擎设置', desc: '配置 BYOK AI 接口与本地优先策略', icon: Settings },
              { id: 'guide' as const, label: '使用指南与 PWA 说明', desc: '双引擎能力对照、iPhone 添加桌面与部署指引', icon: HelpCircle }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleMobileNav(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left ${
                    activeTab === item.id ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-5 w-5 text-brand-600 shrink-0" />
                  <div>
                    <div className="text-sm font-medium">{item.label}</div>
                    <div className="text-xs text-slate-500">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
