import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmojiInput, insertAt } from './EmojiInput';

describe('insertAt', () => {
  it('inserts at the caret and replaces a selection', () => {
    expect(insertAt('About Me', '🚀 ', [0, 0])).toEqual({ next: '🚀 About Me', caret: 3 });
    expect(insertAt('Hi there', '👋', [3, 8])).toEqual({ next: 'Hi 👋', caret: 5 });
  });

  it('appends when there is no known caret and clamps stale positions', () => {
    expect(insertAt('Hi', ' 👋', null)).toEqual({ next: 'Hi 👋', caret: 5 });
    expect(insertAt('Hi', '!', [10, 12])).toEqual({ next: 'Hi!', caret: 3 });
  });
});

describe('EmojiInput', () => {
  it('opens the emoji picker from its button', async () => {
    const onValueChange = vi.fn();
    render(<EmojiInput value="Hello" onValueChange={onValueChange} aria-label="Heading" />);
    const button = screen.getByRole('button', { name: 'Insert emoji' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByRole('dialog', { name: 'Emoji picker' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});
