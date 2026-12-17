import { escapeHtml, escapeMarkdown, isValidEmail, safeUrl } from '@profileforge/shared';
import { joinBlocks, renderHeading, renderParagraphs } from '../markdown';
import type { SectionDefinition } from '../types';

export const contactDefinition: SectionDefinition<'contact'> = {
  meta: {
    type: 'contact',
    name: 'Contact',
    description: 'An email CTA and an optional scheduling link.',
    category: 'Connect',
    icon: 'Mail',
  },
  fields: [
    { key: 'heading', label: 'Heading', type: 'text', placeholder: 'Get in Touch' },
    { key: 'message', label: 'Message', type: 'textarea' },
    { key: 'email', label: 'Email', type: 'text', placeholder: 'you@example.com', emoji: false },
    { key: 'calendarUrl', label: 'Scheduling URL', type: 'text', placeholder: 'https://cal.com/…', emoji: false },
    {
      key: 'alignment',
      label: 'Alignment',
      type: 'select',
      options: [
        { label: 'Center', value: 'center' },
        { label: 'Left', value: 'left' },
      ],
    },
  ],
  defaultProps: {
    heading: 'Get in Touch',
    message:
      'Have a project in mind, a question, or just want to say hello? My inbox is always open.',
    email: 'hello@example.com',
    calendarUrl: '',
    alignment: 'center',
  },
  render(props, _ctx) {
    const email = props.email.trim();
    const emailMarkup = isValidEmail(email)
      ? props.alignment === 'center'
        ? `<p align="center">📫 <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>`
        : `📫 [${escapeMarkdown(email)}](mailto:${email})`
      : '';

    const calendar = safeUrl(props.calendarUrl);
    const calendarMarkup = calendar
      ? props.alignment === 'center'
        ? `<p align="center"><a href="${escapeHtml(calendar)}">Book a call →</a></p>`
        : `[Book a call →](${calendar})`
      : '';

    const message =
      props.alignment === 'center'
        ? `<p align="center">${escapeHtml(props.message.trim())}</p>`
        : renderParagraphs(props.message);

    return joinBlocks([
      renderHeading(2, props.heading, props.alignment),
      message,
      emailMarkup,
      calendarMarkup,
    ]);
  },
};
