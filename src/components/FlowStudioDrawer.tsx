import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Film,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useFlowPreview } from '../context/FlowPreviewContext';
import {
  FLOW_MEDIA_SLOT_LIST,
  formatFlowDropInPath,
  formatMediaBytes,
  getFlowMediaStatusLabel,
  type FlowMediaSourceKind,
  type FlowSlotId,
  type FlowSlotMetadata,
} from '../data/flowMedia';
import { useReducedMotion } from '../engine/useReducedMotion';
import type { Locale } from '../types/site';

export interface FlowStudioDrawerProps {
  locale: Locale;
}

type CopyFeedbackKey = `${FlowSlotId}:path` | `${FlowSlotId}:prompt`;

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* Fall through to textarea fallback */
    }
  }
  if (typeof document === 'undefined') {
    return false;
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function getStatusBadgeStyle(sourceKind: FlowMediaSourceKind): {
  color: string;
  backgroundColor: string;
  borderColor: string;
} {
  switch (sourceKind) {
    case 'live-flow-video':
      return {
        color: 'var(--accent-cyan)',
        backgroundColor: 'rgba(0, 102, 184, 0.10)',
        borderColor: 'rgba(0, 102, 184, 0.30)',
      };
    case 'live-flow-still':
      return {
        color: 'var(--accent-cyan)',
        backgroundColor: 'rgba(0, 102, 184, 0.07)',
        borderColor: 'rgba(0, 102, 184, 0.22)',
      };
    case 'audition-video':
    case 'audition-still':
      return {
        color: 'var(--accent-gold)',
        backgroundColor: 'rgba(158, 88, 0, 0.10)',
        borderColor: 'rgba(158, 88, 0, 0.30)',
      };
    case 'default-still':
      return {
        color: 'var(--text-muted)',
        backgroundColor: '#F4F7FC',
        borderColor: 'var(--border-hairline)',
      };
  }
}

export function FlowStudioDrawer({ locale }: FlowStudioDrawerProps) {
  const {
    drawerOpen,
    focusedSlotId,
    activeVideoCount,
    activeOverrideCount,
    closeDrawer,
    resolveSlot,
    setSlotAuditionFile,
    clearSlotAudition,
    clearAllAuditions,
  } = useFlowPreview();

  const reducedMotion = useReducedMotion();
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const slotCardRefs = useRef<Partial<Record<FlowSlotId, HTMLElement | null>>>({});
  const fileInputRefs = useRef<Partial<Record<FlowSlotId, HTMLInputElement | null>>>({});
  const copyResetTimerRef = useRef<number | null>(null);

  const [entered, setEntered] = useState<boolean>(false);
  const [dragSlotId, setDragSlotId] = useState<FlowSlotId | null>(null);
  const [copiedKey, setCopiedKey] = useState<CopyFeedbackKey | null>(null);
  const [slotErrors, setSlotErrors] = useState<Partial<Record<FlowSlotId, string>>>({});

  const handleClose = useCallback(() => {
    closeDrawer();
    window.requestAnimationFrame(() => {
      previousFocusRef.current?.focus();
    });
  }, [closeDrawer]);

  /* Drawer mount transition, body scroll lock, ESC handling, and focus management */
  useEffect(() => {
    if (!drawerOpen || typeof document === 'undefined') {
      setEntered(false);
      return undefined;
    }

    if (document.activeElement instanceof HTMLElement) {
      previousFocusRef.current = document.activeElement;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let rafId = 0;
    if (reducedMotion) {
      setEntered(true);
      closeButtonRef.current?.focus();
    } else {
      rafId = window.requestAnimationFrame(() => {
        setEntered(true);
        closeButtonRef.current?.focus();
      });
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen, handleClose, reducedMotion]);

  /* Scroll focused slot into view if drawer opened for a specific slot */
  useEffect(() => {
    if (!drawerOpen || !focusedSlotId) {
      return;
    }
    const targetCard = slotCardRefs.current[focusedSlotId];
    if (targetCard && typeof targetCard.scrollIntoView === 'function') {
      targetCard.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [drawerOpen, focusedSlotId, reducedMotion]);

  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async (key: CopyFeedbackKey, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (!ok) {
      return;
    }
    setCopiedKey(key);
    if (copyResetTimerRef.current !== null) {
      window.clearTimeout(copyResetTimerRef.current);
    }
    copyResetTimerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      copyResetTimerRef.current = null;
    }, 1800);
  }, []);

  const applyFileToSlot = useCallback(
    (slotId: FlowSlotId, file: File | undefined) => {
      if (!file) {
        return;
      }
      const result = setSlotAuditionFile(slotId, file);
      if (!result.ok) {
        const message =
          result.error === 'empty-file'
            ? locale === 'zh'
              ? '所选文件为空，请重新选择有效的 MP4/WebM 或图片文件。'
              : 'Selected file is empty. Choose a valid MP4, WebM, or image file.'
            : locale === 'zh'
              ? '不支持的文件格式，请拖入 MP4、WebM 视频或常见静帧图片。'
              : 'Unsupported format. Drop an MP4, WebM video, or image file.';
        setSlotErrors((prev) => ({ ...prev, [slotId]: message }));
        return;
      }
      setSlotErrors((prev) => {
        if (!prev[slotId]) {
          return prev;
        }
        const next = { ...prev };
        delete next[slotId];
        return next;
      });
    },
    [locale, setSlotAuditionFile],
  );

  const handleFileInputChange = useCallback(
    (slotId: FlowSlotId, event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      applyFileToSlot(slotId, file);
      event.target.value = '';
    },
    [applyFileToSlot],
  );

  const handleDragOver = useCallback((slotId: FlowSlotId, event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setDragSlotId((prev) => (prev === slotId ? prev : slotId));
  }, []);

  const handleDragLeave = useCallback((slotId: FlowSlotId, event: DragEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDragSlotId((prev) => (prev === slotId ? null : prev));
    }
  }, []);

  const handleDrop = useCallback(
    (slotId: FlowSlotId, event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      setDragSlotId(null);
      const file = event.dataTransfer.files?.[0];
      applyFileToSlot(slotId, file);
    },
    [applyFileToSlot],
  );

  if (!drawerOpen || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[75] flex justify-end">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={handleClose}
        className="fixed inset-0"
        style={{
          backgroundColor: 'rgba(244, 247, 252, 0.78)',
          opacity: entered ? 1 : 0,
          transitionProperty: 'opacity',
          transitionDuration: '200ms',
          transitionTimingFunction: 'var(--ease-out-quart)',
        }}
      />

      {/* M07 Two-Primitive Glass Drawer: clip-path on glass surface, opacity+transform on inner shell */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="cryo-glass fixed inset-y-0 right-0 z-10 flex h-full w-full max-w-[540px] flex-col"
        style={{
          position: 'fixed',
          borderRadius: '18px 0 0 18px',
          backgroundColor: '#FFFFFF',
          borderLeft: '1px solid rgba(11, 19, 36, 0.12)',
          boxShadow: '-20px 0 56px rgba(15, 28, 58, 0.10)',
          clipPath: entered
            ? 'inset(0% 0% 0% 0% round 18px 0 0 18px)'
            : 'inset(0% 0% 0% 100% round 18px 0 0 18px)',
          transitionProperty: 'clip-path',
          transitionDuration: '260ms',
          transitionTimingFunction: 'var(--ease-out-quart)',
        }}
      >
        <div
          className="flex h-full flex-col"
          style={{
            opacity: entered ? 1 : 0,
            transform: entered ? 'translate3d(0, 0, 0)' : 'translate3d(16px, 0, 0)',
            transitionProperty: 'opacity, transform',
            transitionDuration: '220ms',
            transitionTimingFunction: 'var(--ease-out-quart)',
          }}
        >
          {/* Drawer Header */}
          <div
            className="flex items-start justify-between gap-4 border-b px-5 py-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Film size={18} style={{ color: 'var(--accent-cyan)' }} aria-hidden="true" />
                <h2 id={titleId} className="type-subhead">
                  {locale === 'zh' ? 'Flow 影院媒体工作台' : 'Flow Cinema Media Studio'}
                </h2>
              </div>
              <p
                className="type-sm mt-1 tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {locale === 'zh'
                  ? `共 8 个槽位 · ${activeVideoCount} 个动态视频就绪 · ${activeOverrideCount} 个本地试映`
                  : `8 slots · ${activeVideoCount} active videos · ${activeOverrideCount} local auditions`}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {activeOverrideCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllAuditions}
                  className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 type-sm"
                  style={{
                    backgroundColor: 'rgba(158, 88, 0, 0.08)',
                    borderColor: 'var(--border-gold)',
                    color: 'var(--accent-gold)',
                    fontWeight: 600,
                  }}
                >
                  <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />
                  <span>{locale === 'zh' ? '全部重置' : 'Reset all'}</span>
                </button>
              )}

              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleClose}
                aria-label={locale === 'zh' ? '关闭 Flow 媒体工作台' : 'Close Flow Media Studio'}
                className="interactive-transition inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border"
                style={{
                  backgroundColor: '#F4F7FC',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <X size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Workflow Tip Banner */}
          <div
            className="border-b px-5 py-3.5"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: '#F4F7FC',
            }}
          >
            <p className="type-sm" style={{ color: 'var(--text-muted)' }}>
              {locale === 'zh'
                ? '拖入本地 MP4 / WebM / 静帧即可零延迟实时试映；定稿后按下方目标路径放入 public/media/flow/ 目录，开发态自动热更新并同步打包至 GitHub Pages。'
                : 'Drop local MP4, WebM, or still images below for instant live auditioning. For permanent deployment, copy finals to public/media/flow/ for automatic Vite HMR and GitHub Pages builds.'}
            </p>
          </div>

          {/* Scrollable 8-Slot List */}
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {FLOW_MEDIA_SLOT_LIST.map((slot: FlowSlotMetadata) => {
              const resolved = resolveSlot(slot.id);
              const statusStyle = getStatusBadgeStyle(resolved.sourceKind);
              const statusLabel = getFlowMediaStatusLabel(resolved.sourceKind, locale);
              const targetFilePath = formatFlowDropInPath(slot.id, 'mp4');
              const isDragging = dragSlotId === slot.id;
              const isFocused = focusedSlotId === slot.id;
              const pathCopied = copiedKey === `${slot.id}:path`;
              const promptCopied = copiedKey === `${slot.id}:prompt`;
              const errorMessage = slotErrors[slot.id];

              return (
                <article
                  key={slot.id}
                  ref={(node) => {
                    slotCardRefs.current[slot.id] = node;
                  }}
                  onDragOver={(event) => handleDragOver(slot.id, event)}
                  onDragLeave={(event) => handleDragLeave(slot.id, event)}
                  onDrop={(event) => handleDrop(slot.id, event)}
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: isDragging
                      ? 'rgba(0, 102, 184, 0.06)'
                      : '#F8FAFE',
                    borderColor: isDragging
                      ? 'var(--accent-cyan)'
                      : isFocused
                        ? 'var(--border-gold)'
                        : 'var(--border-hairline)',
                    boxShadow: '0 4px 14px rgba(15, 28, 58, 0.04)',
                    transitionProperty: 'background-color, border-color, box-shadow',
                    transitionDuration: 'var(--duration-fast)',
                    transitionTimingFunction: 'var(--ease-out-quart)',
                  }}
                >
                  {/* Top Row: Thumbnail + Slot Header */}
                  <div className="flex flex-col gap-3.5 sm:flex-row">
                    <div
                      className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border sm:w-36"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-vacuum)',
                      }}
                    >
                      {resolved.hasVideo ? (
                        <video
                          key={`thumb-${resolved.mediaKey}`}
                          muted
                          playsInline
                          loop
                          autoPlay={!reducedMotion}
                          poster={resolved.posterUrl}
                          className="h-full w-full object-cover"
                        >
                          {resolved.auditionVideoUrl ? (
                            <source
                              src={resolved.auditionVideoUrl}
                              type={resolved.auditionVideoMime}
                            />
                          ) : (
                            <>
                              {resolved.videoWebmUrl && (
                                <source src={resolved.videoWebmUrl} type="video/webm" />
                              )}
                              {resolved.videoMp4Url && (
                                <source src={resolved.videoMp4Url} type="video/mp4" />
                              )}
                            </>
                          )}
                        </video>
                      ) : (
                        <img
                          src={resolved.posterUrl}
                          alt={slot.title[locale]}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      )}

                      <span
                        className="type-sm tabular-nums absolute bottom-1.5 left-1.5 rounded px-1.5 py-0.5"
                        style={{
                          backgroundColor: 'rgba(255, 255, 255, 0.90)',
                          border: '1px solid rgba(11, 19, 36, 0.10)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {slot.aspectRatio}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="type-sm inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5"
                          style={statusStyle}
                        >
                          {resolved.hasVideo ? (
                            <Film size={14} aria-hidden="true" />
                          ) : (
                            <ImageIcon size={14} aria-hidden="true" />
                          )}
                          <span>{statusLabel}</span>
                        </span>

                        <span
                          className="type-sm tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {slot.recommendedDurationSec}
                          {resolved.bytes ? ` · ${formatMediaBytes(resolved.bytes)}` : ''}
                        </span>
                      </div>

                      <h3 className="type-subhead mt-2">{slot.title[locale]}</h3>
                      <p className="type-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {slot.placement[locale]}
                      </p>
                      <p
                        className="type-sm mt-1 truncate tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                        title={targetFilePath}
                      >
                        {targetFilePath}
                      </p>
                    </div>
                  </div>

                  {/* Flow Prompt Summary */}
                  <p
                    className="type-sm mt-3 rounded-lg border px-3 py-2"
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'rgba(11, 19, 36, 0.08)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {slot.flowPromptBrief[locale]}
                  </p>

                  {/* Inline Validation Error */}
                  {errorMessage && (
                    <p
                      role="alert"
                      className="type-sm mt-2"
                      style={{ color: 'var(--accent-gold)' }}
                    >
                      {errorMessage}
                    </p>
                  )}

                  {/* Action Controls Row (>= 44px hit targets) */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      ref={(node) => {
                        fileInputRefs.current[slot.id] = node;
                      }}
                      type="file"
                      accept="video/mp4,video/webm,image/*"
                      onChange={(event) => handleFileInputChange(slot.id, event)}
                      className="sr-only"
                      aria-label={
                        locale === 'zh'
                          ? `为 ${slot.title.zh} 选择本地试映媒体文件`
                          : `Choose local audition media for ${slot.title.en}`
                      }
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRefs.current[slot.id]?.click()}
                      className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 type-sm"
                      style={{
                        backgroundColor: 'rgba(0, 102, 184, 0.09)',
                        borderColor: 'var(--border-coherent)',
                        color: 'var(--accent-cyan)',
                        fontWeight: 600,
                      }}
                    >
                      <Upload size={15} strokeWidth={2} aria-hidden="true" />
                      <span>{locale === 'zh' ? '选择 / 拖入试映' : 'Audition file'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        void handleCopy(`${slot.id}:path`, targetFilePath);
                      }}
                      className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 type-sm"
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderColor: pathCopied
                          ? 'var(--border-coherent)'
                          : 'var(--border-hairline)',
                        color: pathCopied ? 'var(--accent-cyan)' : 'var(--text-primary)',
                      }}
                    >
                      {pathCopied ? (
                        <Check size={15} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Copy size={15} strokeWidth={2} aria-hidden="true" />
                      )}
                      <span>
                        {pathCopied
                          ? locale === 'zh'
                            ? '路径已复制'
                            : 'Path copied'
                          : locale === 'zh'
                            ? '复制目标路径'
                            : 'Copy path'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        void handleCopy(`${slot.id}:prompt`, slot.flowPromptEn);
                      }}
                      className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 type-sm"
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderColor: promptCopied
                          ? 'var(--border-gold)'
                          : 'var(--border-hairline)',
                        color: promptCopied ? 'var(--accent-gold)' : 'var(--text-primary)',
                      }}
                    >
                      {promptCopied ? (
                        <Check size={15} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Sparkles size={15} strokeWidth={2} aria-hidden="true" />
                      )}
                      <span>
                        {promptCopied
                          ? locale === 'zh'
                            ? '提示词已复制'
                            : 'Prompt copied'
                          : locale === 'zh'
                            ? '复制 Flow 提示词'
                            : 'Copy prompt'}
                      </span>
                    </button>

                    {resolved.hasAuditionOverride && (
                      <button
                        type="button"
                        onClick={() => clearSlotAudition(slot.id)}
                        className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 type-sm"
                        style={{
                          backgroundColor: 'rgba(158, 88, 0, 0.08)',
                          borderColor: 'var(--border-gold)',
                          color: 'var(--accent-gold)',
                        }}
                      >
                        <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />
                        <span>{locale === 'zh' ? '清除试映' : 'Clear'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </aside>
    </div>,
    document.body,
  );
}

export default FlowStudioDrawer;
