import {
  escapeHtml,
  escapeMarkdown,
  escapeTableCell,
  safeUrl,
  type FeaturedProjectsProps,
  type ProjectItem,
} from '@profileforge/shared';
import { joinBlocks, renderHeading } from '../markdown';
import type { SectionDefinition } from '../types';

function metaLine(project: ProjectItem): string {
  const parts: string[] = [];
  if (project.language.trim()) parts.push(project.language.trim());
  if (project.stars > 0) parts.push(`★ ${project.stars}`);
  return parts.length ? parts.join(' · ') : '';
}

function renderList(projects: ProjectItem[]): string {
  return projects
    .map((project) => {
      const name = escapeMarkdown(project.name);
      const href = safeUrl(project.url);
      const title = href ? `[${name}](${href})` : `**${name}**`;
      const description = project.description.trim()
        ? ` — ${escapeMarkdown(project.description)}`
        : '';
      const meta = metaLine(project);
      return `- ${title}${description}${meta ? `  \n  <sub>${escapeHtml(meta)}</sub>` : ''}`;
    })
    .join('\n');
}

function renderTable(projects: ProjectItem[]): string {
  const header = '| Project | Description | Stack |\n| :------ | :---------- | :---- |';
  const rows = projects.map((project) => {
    const href = safeUrl(project.url);
    const name = escapeTableCell(project.name);
    const title = href ? `[${name}](${href})` : name;
    const stack = [project.language, project.stars > 0 ? `★ ${project.stars}` : '']
      .filter(Boolean)
      .join(' · ');
    return `| ${title} | ${escapeTableCell(project.description)} | ${escapeTableCell(stack)} |`;
  });
  return [header, ...rows].join('\n');
}

function renderCards(projects: ProjectItem[]): string {
  const cells = projects.map((project) => {
    const href = safeUrl(project.url);
    const title = href
      ? `<a href="${escapeHtml(href)}"><strong>${escapeHtml(project.name)}</strong></a>`
      : `<strong>${escapeHtml(project.name)}</strong>`;
    const meta = metaLine(project);
    return `<td width="50%" valign="top">
  <h3>${title}</h3>
  <p>${escapeHtml(project.description)}</p>
  <p><sub>${escapeHtml(meta)}</sub></p>
</td>`;
  });

  const rows: string[] = [];
  for (let index = 0; index < cells.length; index += 2) {
    const pair = cells.slice(index, index + 2);
    if (pair.length === 1) pair.push('<td width="50%"></td>');
    rows.push(`<tr>\n${pair.join('\n')}\n</tr>`);
  }
  return `<table>\n${rows.join('\n')}\n</table>`;
}

export const featuredProjectsDefinition: SectionDefinition<'featuredProjects'> = {
  meta: {
    type: 'featuredProjects',
    name: 'Featured Projects',
    description: 'Showcase repositories as a list, table, or card grid.',
    category: 'Showcase',
    icon: 'FolderGit2',
  },
  fields: [
    { key: 'heading', label: 'Heading', type: 'text', placeholder: 'Featured Projects' },
    {
      key: 'layout',
      label: 'Layout',
      type: 'select',
      options: [
        { label: 'List', value: 'list' },
        { label: 'Table', value: 'table' },
        { label: 'Cards', value: 'cards' },
      ],
    },
    {
      key: 'projects',
      label: 'Projects',
      type: 'objectList',
      itemLabelKey: 'name',
      addLabel: 'Add project',
      itemFields: [
        { key: 'name', label: 'Name', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' },
        { key: 'url', label: 'Repository URL', type: 'text', placeholder: 'https://github.com/…', emoji: false },
        { key: 'language', label: 'Language', type: 'text', placeholder: 'TypeScript', emoji: false },
        { key: 'stars', label: 'Stars', type: 'number', min: 0, max: 2000000 },
      ],
    },
  ],
  defaultProps: {
    heading: 'Featured Projects',
    layout: 'list',
    projects: [
      {
        name: 'your-best-project',
        description: 'One line on what it does and who it helps.',
        url: 'https://github.com/octocat/your-best-project',
        language: 'TypeScript',
        stars: 0,
      },
      {
        name: 'dotfiles',
        description: 'My terminal, editor, and shell configuration.',
        url: 'https://github.com/octocat/dotfiles',
        language: 'Shell',
        stars: 0,
      },
    ],
  },
  render(props, _ctx) {
    const projects = props.projects.filter((project) => project.name.trim());
    if (projects.length === 0) return renderHeading(2, props.heading);
    const body =
      props.layout === 'table'
        ? renderTable(projects)
        : props.layout === 'cards'
          ? renderCards(projects)
          : renderList(projects);
    return joinBlocks([renderHeading(2, props.heading), body]);
  },
};
