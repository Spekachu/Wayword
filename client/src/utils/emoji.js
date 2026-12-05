// Helpers for free-form emoji stickers (native device emoji keyboards, paste, picker).
// Stickers are stored as plain UTF-16 strings, so complex sequences (ZWJ families,
// skin tones, flags, keycaps) round-trip safely through JSON export/import and
// LZ-String sync links.

const HAS_EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;

// Fallback (browsers without Intl.Segmenter): one full emoji sequence
const EMOJI_SEQUENCE =
  /\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*(?:[\u{E0020}-\u{E007F}]+)?/u;

const MAX_STICKER_LENGTH = 32; // UTF-16 code units; longest real emoji sequences are ~14

/** Return the first emoji grapheme in a string, or '' if none. */
export function extractFirstEmoji(input) {
  const text = String(input || '').trim();
  if (!text) return '';

  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    for (const { segment } of segmenter.segment(text)) {
      if (HAS_EMOJI.test(segment) && segment.length <= MAX_STICKER_LENGTH) {
        return segment;
      }
    }
    return '';
  }

  const match = text.match(EMOJI_SEQUENCE);
  return match ? match[0] : '';
}

/** Normalize any incoming sticker value (imports, sync links, legacy data). */
export function sanitizeSticker(value) {
  if (typeof value !== 'string' || !value) return '';
  return extractFirstEmoji(value.slice(0, 64));
}
