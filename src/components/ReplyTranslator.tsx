import { useState } from 'react';
import { Check, Copy, Loader2, RotateCcw, Send } from 'lucide-react';
import { IdolSubscription, KoreanTone, ReplyTranslationResult } from '../types';

interface ReplyTranslatorProps {
  activeIdol: IdolSubscription | null;
}

const TONE_OPTIONS: { id: KoreanTone; label: string; desc: string }[] = [
  { id: 'polite_warm', label: '親切敬語 (해요체)', desc: '最安全溫暖，韓國粉絲最常用' },
  { id: 'cute_aegyo', label: '可愛撒嬌 (애교체)', desc: '語尾軟萌親暱，帶一點可愛語氣' },
  { id: 'casual_close', label: '親近半語 (반말)', desc: '適合姐姐/哥哥粉或同齡親近感' },
  { id: 'formal_sincere', label: '真誠應援 (敬重版)', desc: '適合長文告白、紀念日或感謝' },
];

const QUICK_INSPIRATIONS: { title: string; text: string }[] = [
  { title: '早安問候', text: '早安！今天也要元氣滿滿地度過喔，記得吃早餐！' },
  { title: '舞台稱讚', text: '今天的舞台真的帥到說不出話來，辛苦了！' },
  { title: '關心休息', text: '最近天氣變冷了，工作再忙也要記得按時吃飯、早點休息喔！' },
  { title: '永遠應援', text: '不管什麼時候我都會一直站在你這邊為你加油的！' },
];

export function ReplyTranslator({ activeIdol }: ReplyTranslatorProps) {
  const [inputText, setInputText] = useState('');
  const [tone, setTone] = useState<KoreanTone>('polite_warm');
  const [fanRelation, setFanRelation] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReplyTranslationResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleTranslate(e: React.FormEvent) {
    e.preventDefault();
    if (!inputText.trim()) {
      setError('請先輸入想傳給偶像的中文內容。');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/translate-to-korean', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText.trim(),
          tone,
          idolNickname: activeIdol?.nickname ?? '',
          fanRelation: fanRelation.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '翻譯成韓文時發生錯誤。');
      }
      setResult(data as ReplyTranslationResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : '翻譯過程發生未知錯誤。');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setError('瀏覽器拒絕存取剪貼簿，請手動選取複製。');
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
          把想對偶像說的話，變成最自然的韓文
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          輸入你想傳給偶像的中文訊息，挑選適合的語氣與敬語程度，生成韓國粉絲真實慣用的自然韓文並一鍵複製。
        </p>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form */}
        <form
          onSubmit={handleTranslate}
          className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="fan-chinese-input" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                你想說的中文
              </label>
              <div className="flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
                <span className="font-mono-num">{inputText.length} 字</span>
                {inputText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputText('');
                      setResult(null);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>清空</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="fan-chinese-input"
              rows={5}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="例如：今天練習一定很累吧！天氣變涼了要多穿衣服，不管怎樣我都會一直支持你的！"
              className="w-full px-3.5 py-3 text-sm leading-relaxed rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] resize-y"
            />

            {/* Quick Phrase Templates */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">常用靈感：</span>
              {QUICK_INSPIRATIONS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setInputText(item.text)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>

          {/* Tone Selection */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
              回覆語氣選擇
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TONE_OPTIONS.map((opt) => {
                const isSelected = tone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTone(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Self-Reference */}
          <div className="space-y-1">
            <label htmlFor="fan-relation" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              稱呼／粉絲身分補充（選填）
            </label>
            <input
              id="fan-relation"
              type="text"
              value={fanRelation}
              onChange={(e) => setFanRelation(e.target.value)}
              placeholder="例如：姐姐粉 (누나)、台灣粉絲、今天剛看完演唱會"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-on-solid)] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>正在轉換為自然韓文...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>翻譯成韓文</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Korean Translation Result & Copy Button */}
        <div className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 min-h-[380px] flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              韓文翻譯結果
            </h2>

            {result && (
              <button
                type="button"
                onClick={() => void handleCopy(result.primaryKorean, 'primary')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-on-solid)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedKey === 'primary' ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>已複製！</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>複製韓文</span>
                  </>
                )}
              </button>
            )}
          </div>

          {!isLoading && !result && (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                等待翻譯內容
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                在左側輸入中文並點選「翻譯成韓文」，系統會為你產生自然道地的韓文訊息與專屬複製按鈕。
              </p>
            </div>
          )}

          {isLoading && (
            <div className="flex-1 py-6 space-y-4">
              <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            </div>
          )}

          {!isLoading && result && (
            <div className="pt-4 space-y-5">
              {/* Primary Korean Box */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-lg sm:text-xl font-semibold leading-relaxed text-slate-900 dark:text-slate-50 whitespace-pre-wrap break-words">
                    {result.primaryKorean}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopy(result.primaryKorean, 'primary-icon')}
                    title="複製韓文"
                    aria-label="複製主要韓文翻譯"
                    className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors cursor-pointer shrink-0"
                  >
                    {copiedKey === 'primary-icon' || copiedKey === 'primary' ? (
                      <Check className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {result.romanizationHint && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    發音參考：{result.romanizationHint}
                  </p>
                )}

                {result.naturalExplanation && (
                  <p className="text-xs leading-relaxed text-[var(--accent-text)] bg-[var(--accent-soft)] rounded-lg px-3 py-2">
                    語感確認：{result.naturalExplanation}
                  </p>
                )}
              </div>

              {/* Alternatives */}
              {result.alternatives && result.alternatives.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    其他自然說法（點按鈕可直接複製）
                  </h3>
                  <div className="space-y-2">
                    {result.alternatives.map((alt, index) => {
                      const altKey = `alt-${index}`;
                      return (
                        <div
                          key={altKey}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {alt.label}
                            </div>
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 break-words">
                              {alt.korean}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopy(alt.korean, altKey)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {copiedKey === altKey ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                                <span>已複製</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>複製</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Key Phrases */}
              {result.keyPhrases && result.keyPhrases.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    實用單字小抄
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {result.keyPhrases.map((phrase, idx) => (
                      <div
                        key={idx}
                        className="flex items-baseline justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {phrase.korean}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 text-right">
                          {phrase.meaning}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
