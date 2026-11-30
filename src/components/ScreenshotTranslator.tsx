import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Maximize2,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { IdolSubscription, ScreenshotTranslationResult } from '../types';

interface ScreenshotTranslatorProps {
  activeIdol: IdolSubscription | null;
}

type PlatformOption = '自動偵測' | 'Bubble' | 'Weverse DM';

async function readImageFileForUpload(file: File): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.readAsDataURL(file);
  });

  // If smaller than 1.8MB, send original directly for maximum Hangul clarity
  if (file.size <= 1_800_000) {
    return {
      base64: dataUrl,
      mimeType: file.type || 'image/png',
      previewUrl: dataUrl,
    };
  }

  // Otherwise lightly downscale max dimension to 1800px while preserving legibility
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1800;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ base64: dataUrl, mimeType: file.type || 'image/png', previewUrl: dataUrl });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const resized = canvas.toDataURL('image/jpeg', 0.9);
      resolve({ base64: resized, mimeType: 'image/jpeg', previewUrl: resized });
    };
    img.onerror = () => {
      resolve({ base64: dataUrl, mimeType: file.type || 'image/png', previewUrl: dataUrl });
    };
    img.src = dataUrl;
  });
}

export function ScreenshotTranslator({ activeIdol }: ScreenshotTranslatorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [platform, setPlatform] = useState<PlatformOption>('自動偵測');
  const [fanNickname, setFanNickname] = useState('');
  const [idolNicknameOverride, setIdolNicknameOverride] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScreenshotTranslationResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const effectiveIdolNickname = idolNicknameOverride.trim() || activeIdol?.nickname || '';

  const runTranslation = useCallback(
    async (payload: { base64: string; mimeType: string }) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/translate-screenshot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: payload.base64,
            mimeType: payload.mimeType,
            platform: platform === '自動偵測' ? '' : platform,
            idolNickname: effectiveIdolNickname,
            fanNickname: fanNickname.trim(),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || '截圖翻譯失敗，請稍後再試。');
        }
        setResult(data as ScreenshotTranslationResult);
      } catch (err) {
        setError(err instanceof Error ? err.message : '翻譯過程發生未知錯誤。');
      } finally {
        setIsLoading(false);
      }
    },
    [platform, effectiveIdolNickname, fanNickname]
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        setError('請上傳圖片格式檔案（PNG、JPG、WEBP 等截圖）。');
        return;
      }
      setError(null);
      setResult(null);
      try {
        const prepared = await readImageFileForUpload(file);
        setPreviewUrl(prepared.previewUrl);
        const payload = { base64: prepared.base64, mimeType: prepared.mimeType };
        setImagePayload(payload);
        await runTranslation(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : '無法讀取圖片檔案。');
      }
    },
    [runTranslation]
  );

  // Support Ctrl+V / Cmd+V pasting screenshots directly
  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void handleFileSelected(file);
            return;
          }
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFileSelected]);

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

  function handleCopyAll() {
    if (!result?.messages?.length) return;
    const formatted = result.messages
      .map((m) => {
        if (m.speaker === 'date_divider') return `--- ${m.translatedZh || m.originalKorean} ---`;
        const who = m.speaker === 'fan' ? '我' : result.idolNameFound || effectiveIdolNickname || '偶像';
        const time = m.timestamp ? ` (${m.timestamp})` : '';
        return `${who}${time}：${m.translatedZh}`;
      })
      .join('\n');
    void handleCopy(formatted, 'all');
  }

  function handleClear() {
    setPreviewUrl(null);
    setImagePayload(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
          想知道你家偶像對你說什麼嗎
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          上傳 Bubble 或 Weverse DM 聊天室截圖，AI 會自動分辨氣泡順序、撒嬌語尾、省略主詞與流行語，翻成自然準確的繁體中文。
        </p>
      </div>

      {/* Upload Dropzone & Context Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        {/* Upload Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFileSelected(file);
          }}
          className={`relative rounded-xl border-2 border-dashed transition-colors duration-150 p-6 sm:p-8 text-center ${
            isDragging
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-slate-300 dark:border-slate-700 hover:border-[var(--accent)] bg-slate-50/70 dark:bg-slate-800/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileSelected(file);
            }}
          />

          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center">
              <ImagePlus className="w-6 h-6" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-on-solid)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>上傳聊天室截圖</span>
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                支援點擊選圖、拖曳檔案，或直接在頁面按 <span className="font-mono-num">Ctrl+V</span> / <span className="font-mono-num">⌘V</span> 貼上截圖
              </p>
            </div>
          </div>
        </div>

        {/* Context Options Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              聊天平台風格
            </label>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['自動偵測', 'Bubble', 'Weverse DM'] as PlatformOption[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPlatform(opt)}
                  className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    platform === opt
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="idol-hint" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              偶像暱稱參考
            </label>
            <input
              id="idol-hint"
              type="text"
              value={idolNicknameOverride}
              onChange={(e) => setIdolNicknameOverride(e.target.value)}
              placeholder={activeIdol ? `預設使用：${activeIdol.nickname}` : '選填，幫助辨識稱呼'}
              className="w-full px-3 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="fan-name-hint" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              你在 App 裡的設定暱稱（選填）
            </label>
            <input
              id="fan-name-hint"
              type="text"
              value={fanNickname}
              onChange={(e) => setFanNickname(e.target.value)}
              placeholder="例如：小美 / OO（泡泡代稱）"
              className="w-full px-3 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          {imagePayload && (
            <button
              type="button"
              onClick={() => void runTranslation(imagePayload)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>重試翻譯</span>
            </button>
          )}
        </div>
      )}

      {/* Translation Result Area */}
      <section aria-labelledby="translation-result-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="translation-result-heading"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            翻譯結果
          </h2>

          <div className="flex items-center gap-2">
            {imagePayload && (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void runTranslation(imagePayload)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>重新翻譯</span>
              </button>
            )}
            {result && result.messages.length > 0 && (
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent-soft-hover)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedKey === 'all' ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>已複製全部</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>複製全部翻譯</span>
                  </>
                )}
              </button>
            )}
            {previewUrl && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>清除</span>
              </button>
            )}
          </div>
        </div>

        {/* Result Container */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl min-h-[340px] p-5 sm:p-6">
          {!previewUrl && !isLoading && !result && (
            <div className="h-full min-h-[290px] flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                尚未上傳聊天室截圖
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                上傳截圖後，這裡會按照原本對話氣泡順序呈現「繁體中文自然翻譯」、「韓文原文」，以及機翻容易翻錯的語氣或流行語補充說明。
              </p>
            </div>
          )}

          {(previewUrl || isLoading || result) && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Screenshot Thumbnail Column */}
              {previewUrl && (
                <div className="xl:col-span-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>原始截圖</span>
                    <button
                      type="button"
                      onClick={() => setIsLightboxOpen(true)}
                      className="inline-flex items-center gap-1 hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                      <span>放大檢視</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    className="block w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:opacity-95 transition-opacity cursor-zoom-in"
                  >
                    <img
                      src={previewUrl}
                      alt="上傳的偶像聊天室截圖預覽"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[460px] object-contain mx-auto"
                    />
                  </button>
                </div>
              )}

              {/* Translated Conversation Column */}
              <div className={previewUrl ? 'xl:col-span-8 space-y-4' : 'xl:col-span-12 space-y-4'}>
                {isLoading && (
                  <div className="space-y-4 py-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--accent-text)]">
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>正在辨識韓文對話與語氣細節...</span>
                    </div>
                    <div className="space-y-3">
                      <div className="w-3/4 h-20 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                      <div className="w-2/3 h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                      <div className="w-1/2 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse ml-auto" />
                    </div>
                  </div>
                )}

                {!isLoading && result && (
                  <>
                    {/* Summary Metadata Strip (Unboxed clean text with separators) */}
                    <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {result.detectedPlatform || '聊天室'}
                      </span>
                      {(result.idolNameFound || effectiveIdolNickname) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>對象：{result.idolNameFound || effectiveIdolNickname}</span>
                        </>
                      )}
                      {result.overallTone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>整體語氣：{result.overallTone}</span>
                        </>
                      )}
                    </div>

                    {/* Chat Bubbles */}
                    {result.messages.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                        截圖中沒有偵測到清晰的文字氣泡，建議放大截圖範圍再試一次。
                      </p>
                    ) : (
                      <div className="space-y-3.5">
                        {result.messages.map((msg, idx) => {
                          if (msg.speaker === 'date_divider') {
                            return (
                              <div key={idx} className="py-1 text-center text-xs text-slate-400 dark:text-slate-500">
                                <span>{msg.translatedZh || msg.originalKorean}</span>
                              </div>
                            );
                          }

                          const isFan = msg.speaker === 'fan';
                          const lineCopyId = `msg-${idx}`;

                          return (
                            <div
                              key={idx}
                              className={`flex flex-col ${isFan ? 'items-end' : 'items-start'}`}
                            >
                              <div
                                className={`max-w-[92%] sm:max-w-[84%] rounded-2xl px-4 py-3 space-y-2 border ${
                                  isFan
                                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-slate-900 dark:text-slate-100'
                                    : 'bg-slate-50 dark:bg-slate-800/75 border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {/* Bubble Header Metadata */}
                                <div className="flex items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium">
                                      {isFan
                                        ? '我'
                                        : result.idolNameFound || effectiveIdolNickname || '偶像'}
                                    </span>
                                    {msg.timestamp && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono-num">{msg.timestamp}</span>
                                      </>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => void handleCopy(msg.translatedZh, lineCopyId)}
                                    title="複製此句翻譯"
                                    aria-label="複製此句繁中翻譯"
                                    className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                                  >
                                    {copiedKey === lineCopyId ? (
                                      <Check className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                                    ) : (
                                      <Copy className="w-3 h-3" aria-hidden="true" />
                                    )}
                                  </button>
                                </div>

                                {/* Natural Traditional Chinese Translation */}
                                <p className="text-[15px] leading-relaxed font-medium text-slate-900 dark:text-slate-50 whitespace-pre-wrap">
                                  {msg.translatedZh}
                                </p>

                                {/* Original Korean */}
                                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60 whitespace-pre-wrap">
                                  {msg.originalKorean}
                                </p>

                                {/* Optional Nuance Note */}
                                {msg.nuanceNote && msg.nuanceNote.trim() !== '' && (
                                  <p className="text-xs leading-relaxed text-[var(--accent-text)] bg-white/70 dark:bg-slate-900/60 rounded-lg px-2.5 py-1.5">
                                    語氣筆記：{msg.nuanceNote}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal for Screenshot Inspection */}
      {isLightboxOpen && previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setIsLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="放大檢視截圖"
        >
          <div
            className="relative max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl p-2 border border-slate-200 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              aria-label="關閉預覽"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-slate-900/75 text-white hover:bg-slate-900 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
            <img
              src={previewUrl}
              alt="放大的偶像聊天室截圖"
              referrerPolicy="no-referrer"
              className="max-h-[85vh] w-auto object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
