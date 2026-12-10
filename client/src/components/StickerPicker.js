import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FaXmark } from 'react-icons/fa6';
import { RiEmojiStickerLine } from 'react-icons/ri';
import DoodlePad from './DoodlePad';
import DoodleSvg, { hasDoodleContent } from './DoodleSvg';

const LazyEmojiPicker = lazy(() => import('emoji-picker-react'));

/**
 * Memory Sticker popover & embedded mobile panel for assigning Main + optional 2nd emoji stickers or custom SVG Doodles.
 * Supports native OS emoji keyboard focus, visual grid browsing, and visualViewport keyboard lift.
 */
const StickerPicker = ({
  isBottomSheet,
  showEmojiPicker,
  showVisualEmojiGrid,
  setShowVisualEmojiGrid,
  activeStickerSlot,
  onSelectSlot,
  selectedSticker,
  setSelectedSticker,
  selectedSticker2,
  setSelectedSticker2,
  onSelectEmoji,
  doodle,
  doodle2,
  onSaveDoodle,
  onClose,
  onBlurNativeInput,
  onLayoutChange,
  keyboardInset = 0,
  isCenteredDesktop = false,
  placement = 'inline', // 'embedded' | 'inline'
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('emoji');
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (showEmojiPicker && !prevOpenRef.current) {
      const slotHasDoodle =
        activeStickerSlot === 2 ? hasDoodleContent(doodle2) : hasDoodleContent(doodle);
      setActiveTab(slotHasDoodle ? 'doodle' : 'emoji');
    }
    prevOpenRef.current = showEmojiPicker;
  }, [showEmojiPicker, activeStickerSlot, doodle, doodle2]);

  useEffect(() => {
    if (showEmojiPicker && placement === 'embedded') {
      onLayoutChange?.();
    }
  }, [showEmojiPicker, placement, activeTab, showVisualEmojiGrid, onLayoutChange]);

  if (!showEmojiPicker) return null;

  const isEmbedded = placement === 'embedded';
  const hasDoodle1 = hasDoodleContent(doodle);
  const hasDoodle2 = hasDoodleContent(doodle2);

  const popoverContent = (
    <div
      className={
        isEmbedded
          ? 'bg-white/[0.04] border border-white/15 rounded-2xl overflow-hidden'
          : 'bg-[rgb(var(--ww-card-bg)/0.95)] backdrop-blur-2xl border border-white/15 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden'
      }
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 gap-2">
        <div className="inline-flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('emoji')}
            className={`px-2.5 py-1 rounded-lg transition-colors ${
              activeTab === 'emoji'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            😀 Emoji
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('doodle');
              setShowVisualEmojiGrid(false);
              onBlurNativeInput?.();
            }}
            className={`px-2.5 py-1 rounded-lg transition-colors ${
              activeTab === 'doodle'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            ✏️ Doodle
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {activeTab === 'emoji' && (
            <button
              type="button"
              onClick={() => {
                setShowVisualEmojiGrid((v) => {
                  const next = !v;
                  if (next) onBlurNativeInput?.();
                  return next;
                });
              }}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors ${
                showVisualEmojiGrid
                  ? 'bg-amber-400/25 text-amber-200 border border-amber-300/40'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200'
              }`}
            >
              {showVisualEmojiGrid ? t('card.hideGrid') : t('card.browseEmojis')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emoji picker"
            className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
          >
            <FaXmark className="text-xs" />
          </button>
        </div>
      </div>

      {activeTab === 'doodle' ? (
        <DoodlePad
          activeSlot={activeStickerSlot}
          onSelectSlot={onSelectSlot}
          onClearSlot={(slot) => {
            if (slot === 2) {
              setSelectedSticker2('');
              if (hasDoodle2) onSaveDoodle(null, 2);
            } else {
              setSelectedSticker('');
              if (hasDoodle1) onSaveDoodle(null, 1);
            }
          }}
          doodle={doodle}
          doodle2={doodle2}
          selectedSticker={selectedSticker}
          selectedSticker2={selectedSticker2}
          onSave={onSaveDoodle}
          onCancel={onClose}
        />
      ) : (
        <>
          {/* Dual-slot pill preview mirroring the exact Word Map layout */}
          <div className="px-3 py-2.5 border-b border-white/10 bg-white/[0.03] space-y-2">
            <p className="text-[11px] text-slate-300 leading-snug">
              {t('card.stickerExplain')}
            </p>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSelectSlot(1, { focusNative: !showVisualEmojiGrid })}
                  className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    activeStickerSlot === 1
                      ? 'bg-amber-400/20 border-amber-300/70 ring-1 ring-amber-300/35 text-amber-100'
                      : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {hasDoodle1 ? (
                      <DoodleSvg doodle={doodle} className="w-5 h-5 shrink-0" />
                    ) : selectedSticker ? (
                      <span className="text-lg leading-none">{selectedSticker}</span>
                    ) : (
                      <RiEmojiStickerLine className="w-4 h-4 text-amber-200/85 shrink-0" />
                    )}
                    {activeStickerSlot === 1 && (
                      <span
                        aria-hidden="true"
                        className="ww-blink-cursor inline-block w-[1.5px] h-3.5 bg-amber-300 rounded-full"
                      />
                    )}
                  </span>
                  <span>{t('card.mainSticker')}</span>
                  {(selectedSticker || hasDoodle1) && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSticker('');
                        if (hasDoodle1) onSaveDoodle(null, 1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          setSelectedSticker('');
                          if (hasDoodle1) onSaveDoodle(null, 1);
                        }
                      }}
                      className="ml-0.5 p-0.5 rounded-full hover:bg-rose-500/40 text-slate-300 hover:text-white"
                      aria-label="Clear main sticker"
                    >
                      <FaXmark className="text-[9px]" />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onSelectSlot(2, { focusNative: !showVisualEmojiGrid })}
                  className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    activeStickerSlot === 2
                      ? 'bg-amber-400/20 border-amber-300/70 ring-1 ring-amber-300/35 text-amber-100'
                      : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {hasDoodle2 ? (
                      <DoodleSvg doodle={doodle2} className="w-4 h-4 shrink-0" />
                    ) : selectedSticker2 ? (
                      <span className="text-base leading-none">{selectedSticker2}</span>
                    ) : (
                      <RiEmojiStickerLine className="w-3.5 h-3.5 text-amber-200/80 shrink-0" />
                    )}
                    {activeStickerSlot === 2 && (
                      <span
                        aria-hidden="true"
                        className="ww-blink-cursor inline-block w-[1.5px] h-3.5 bg-amber-300 rounded-full"
                      />
                    )}
                  </span>
                  <span>{t('card.secondSticker')}</span>
                  {(selectedSticker2 || hasDoodle2) && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSticker2('');
                        if (hasDoodle2) onSaveDoodle(null, 2);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          setSelectedSticker2('');
                          if (hasDoodle2) onSaveDoodle(null, 2);
                        }
                      }}
                      className="ml-0.5 p-0.5 rounded-full hover:bg-rose-500/40 text-slate-300 hover:text-white"
                      aria-label="Clear secondary sticker"
                    >
                      <FaXmark className="text-[9px]" />
                    </span>
                  )}
                </button>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 leading-tight">
              {t('card.nativeEmojiHint')}
            </p>
          </div>

          {showVisualEmojiGrid && (
            <Suspense
              fallback={
                <div
                  className="flex items-center justify-center text-xs text-slate-300"
                  style={{ height: isBottomSheet ? 320 : 380 }}
                >
                  Loading emojis…
                </div>
              }
            >
              <LazyEmojiPicker
                onEmojiClick={(emojiData) => {
                  onSelectEmoji(emojiData.emoji);
                }}
                emojiStyle="native"
                width="100%"
                height={isBottomSheet ? 320 : 380}
                theme="dark"
                lazyLoadEmojis
                autoFocusSearch={false}
                previewConfig={{ showPreview: false }}
              />
            </Suspense>
          )}
        </>
      )}
    </div>
  );

  // Embedded directly inside the mobile bottom-sheet card body
  if (isEmbedded) {
    if (!isBottomSheet) return null;
    return popoverContent;
  }

  // Desktop popover positioned to the left of the word card
  if (isBottomSheet) return null;

  return (
    <div
      className={`absolute right-[calc(100%+12px)] w-[21rem] max-h-[calc(100dvh-6rem)] z-50 transition-transform duration-200 ${
        isCenteredDesktop ? 'top-1/2 -translate-y-1/2' : 'bottom-0'
      }`}
      style={
        keyboardInset > 0
          ? {
              transform: isCenteredDesktop
                ? `translateY(calc(-50% - ${Math.max(0, keyboardInset - 8)}px))`
                : `translateY(-${Math.max(0, keyboardInset - 8)}px)`,
            }
          : undefined
      }
    >
      {popoverContent}
    </div>
  );
};

export default StickerPicker;
