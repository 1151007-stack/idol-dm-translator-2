import { useState } from 'react';
import {
  CalendarHeart,
  Check,
  MessageSquareText,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { ActiveTab, IdolSubscription } from '../types';
import { formatSubscriptionDDay, getTodayIsoDate } from '../lib/dateUtils';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  subscriptions: IdolSubscription[];
  activeIdolId: string;
  onSelectIdol: (id: string) => void;
  onAddIdol: (sub: Omit<IdolSubscription, 'id'>) => void;
  onUpdateIdol: (sub: IdolSubscription) => void;
  onDeleteIdol: (id: string) => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  subscriptions,
  activeIdolId,
  onSelectIdol,
  onAddIdol,
  onUpdateIdol,
  onDeleteIdol,
}: SidebarProps) {
  const [formMode, setFormMode] = useState<'closed' | 'add' | 'edit'>('closed');
  const [nickname, setNickname] = useState('');
  const [platform, setPlatform] = useState<IdolSubscription['platform']>('Bubble');
  const [groupName, setGroupName] = useState('');
  const [startDate, setStartDate] = useState(getTodayIsoDate());
  const [formError, setFormError] = useState('');

  const activeIdol =
    subscriptions.find((s) => s.id === activeIdolId) ?? subscriptions[0] ?? null;

  const activeDDay = activeIdol ? formatSubscriptionDDay(activeIdol.startDate) : null;

  function openAddForm() {
    setFormMode('add');
    setNickname('');
    setPlatform('Bubble');
    setGroupName('');
    setStartDate(getTodayIsoDate());
    setFormError('');
  }

  function openEditForm() {
    if (!activeIdol) return;
    setFormMode('edit');
    setNickname(activeIdol.nickname);
    setPlatform(activeIdol.platform);
    setGroupName(activeIdol.groupName ?? '');
    setStartDate(activeIdol.startDate);
    setFormError('');
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = nickname.trim();
    if (!trimmedName) {
      setFormError('請輸入偶像暱稱');
      return;
    }
    if (!startDate) {
      setFormError('請選擇訂閱日期');
      return;
    }

    if (formMode === 'add') {
      onAddIdol({
        nickname: trimmedName,
        platform,
        groupName: groupName.trim() || undefined,
        startDate,
      });
    } else if (formMode === 'edit' && activeIdol) {
      onUpdateIdol({
        id: activeIdol.id,
        nickname: trimmedName,
        platform,
        groupName: groupName.trim() || undefined,
        startDate,
      });
    }
    setFormMode('closed');
    setFormError('');
  }

  return (
    <aside className="w-full lg:w-[276px] lg:shrink-0 bg-white dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
          StarNote
        </span>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="功能選單" className="p-3 space-y-1.5 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => onSelectTab('screenshot')}
          className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
            activeTab === 'screenshot'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          }`}
        >
          <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>聊天室翻譯</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('reply')}
          className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
            activeTab === 'reply'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          }`}
        >
          <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>將你想說的話翻譯</span>
        </button>
      </nav>

      {/* Subscription Days Tracker */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CalendarHeart className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              <span>訂閱天數</span>
            </h2>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--accent-text)] bg-[var(--accent-soft)] hover:bg-[var(--accent-soft-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新增</span>
            </button>
          </div>

          {/* Active Idol Highlight Display */}
          {activeIdol && activeDDay && formMode === 'closed' && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    {activeIdol.nickname}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span>{activeIdol.platform}</span>
                    {activeIdol.groupName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{activeIdol.groupName}</span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openEditForm}
                  title="編輯訂閱紀錄"
                  aria-label="編輯目前偶像訂閱紀錄"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="pt-1 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold tracking-tight text-[var(--accent)] font-mono-num">
                  {activeDDay.label}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                  ({activeIdol.startDate})
                </span>
              </div>

              {!activeDDay.isFuture && activeDDay.nextMilestone && activeDDay.daysToMilestone !== null && (
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
                  距離 D+{activeDDay.nextMilestone} 還有{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {activeDDay.daysToMilestone}
                  </span>{' '}
                  天
                </p>
              )}
            </div>
          )}

          {/* Add / Edit Subscription Form */}
          {formMode !== 'closed' && (
            <form
              onSubmit={handleSave}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {formMode === 'add' ? '新增訂閱偶像' : '編輯訂閱紀錄'}
                </span>
                <button
                  type="button"
                  onClick={() => setFormMode('closed')}
                  className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="關閉表單"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-slate-600 dark:text-slate-400">
                  偶像暱稱
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="例如：珉奎 / Karina"
                  className="w-full px-2.5 py-1.5 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    平台
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as IdolSubscription['platform'])}
                    className="w-full px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  >
                    <option value="Bubble">Bubble</option>
                    <option value="Weverse DM">Weverse DM</option>
                    <option value="其他">其他</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    團體（選填）
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="例如：SVT"
                    className="w-full px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-slate-600 dark:text-slate-400">
                  訂閱開始日期
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono-num focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

              {formError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                {formMode === 'edit' && activeIdol && subscriptions.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteIdol(activeIdol.id);
                      setFormMode('closed');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>刪除</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-on-solid)] transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>儲存</span>
                </button>
              </div>
            </form>
          )}

          {/* Subscription Switcher List */}
          {subscriptions.length > 1 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                所有訂閱 ({subscriptions.length})
              </div>
              <ul className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                {subscriptions.map((sub) => {
                  const dDay = formatSubscriptionDDay(sub.startDate);
                  const isSelected = sub.id === activeIdol?.id;
                  return (
                    <li key={sub.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectIdol(sub.id);
                          setFormMode('closed');
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="truncate pr-2">{sub.nickname}</span>
                        <span className="font-mono-num shrink-0">{dDay.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-200/70 dark:border-slate-800">
          訂閱資料儲存在你的瀏覽器本機，切換偶像會同步帶入翻譯稱呼參考。
        </p>
      </div>
    </aside>
  );
}
