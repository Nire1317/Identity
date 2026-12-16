import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createSection } from '@profileforge/component-library';
import { FieldEditor } from './FieldEditor';
import { getSectionDefinition } from '@profileforge/component-library';

const heroFields = getSectionDefinition('hero').fields;

describe('FieldEditor', () => {
  it('emits text changes', async () => {
    const onChange = vi.fn();
    const field = heroFields.find((entry) => entry.key === 'headline');
    if (!field) throw new Error('headline field missing');

    function Harness() {
      const [value, setValue] = useState('Old');
      return (
        <FieldEditor
          field={field!}
          value={value}
          onChange={(next) => {
            setValue(next as string);
            onChange(next);
          }}
          idPrefix="hero"
        />
      );
    }

    render(<Harness />);
    const input = screen.getByLabelText('Headline');
    await userEvent.clear(input);
    await userEvent.type(input, 'Ada');

    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls.at(-1)?.[0]).toBe('Ada');
  });

  it('adds and removes string list entries', async () => {
    const onChange = vi.fn();
    const field = heroFields.find((entry) => entry.key === 'typingLines');
    if (!field) throw new Error('typingLines field missing');

    const { rerender } = render(
      <FieldEditor field={field} value={['One']} onChange={onChange} idPrefix="hero" />,
    );

    await userEvent.click(screen.getByRole('button', { name: /add item/i }));
    expect(onChange).toHaveBeenLastCalledWith(['One', '']);

    rerender(
      <FieldEditor field={field} value={['One', 'Two']} onChange={onChange} idPrefix="hero" />,
    );
    await userEvent.click(screen.getAllByRole('button', { name: /remove item/i })[0]!);
    expect(onChange).toHaveBeenLastCalledWith(['Two']);
  });

  it('renders select options from the field definition', () => {
    const field = heroFields.find((entry) => entry.key === 'bannerStyle');
    if (!field) throw new Error('bannerStyle field missing');

    render(<FieldEditor field={field} value="gradient" onChange={vi.fn()} idPrefix="hero" />);
    const select = screen.getByLabelText('Banner style') as HTMLSelectElement;
    expect(select.value).toBe('gradient');
    expect(screen.getByRole('option', { name: 'Animated typing SVG' })).toBeInTheDocument();
  });

  it('toggles boolean fields', async () => {
    const section = createSection('footer');
    const definition = getSectionDefinition('footer');
    const field = definition.fields.find((entry) => entry.key === 'showYear');
    if (!field) throw new Error('showYear field missing');

    const onChange = vi.fn();
    render(
      <FieldEditor
        field={field}
        value={section.props.showYear}
        onChange={onChange}
        idPrefix="footer"
      />,
    );
    await userEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(!section.props.showYear);
  });
});
