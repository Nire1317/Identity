import EmojiPicker, { EmojiStyle, Theme } from 'emoji-picker-react';

export const EMOJI_PANEL_SIZE = { width: 320, height: 380 } as const;

/** Loaded on demand by EmojiButton, so the emoji data is not part of the builder bundle. */
export default function EmojiPickerPanel({
  onPick,
  dark,
}: {
  onPick: (emoji: string) => void;
  dark: boolean;
}) {
  return (
    <EmojiPicker
      onEmojiClick={(data) => onPick(data.emoji)}
      // Native glyphs match what GitHub shows and avoid loading emoji images from a CDN.
      emojiStyle={EmojiStyle.NATIVE}
      theme={dark ? Theme.DARK : Theme.LIGHT}
      width={EMOJI_PANEL_SIZE.width}
      height={EMOJI_PANEL_SIZE.height}
      previewConfig={{ showPreview: false }}
      searchPlaceholder="Search emoji"
      lazyLoadEmojis
      autoFocusSearch
    />
  );
}
