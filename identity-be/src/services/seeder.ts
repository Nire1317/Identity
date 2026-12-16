import { officialTemplates, sectionList } from '@profileforge/component-library';
import { BRAND } from '@profileforge/shared';
import type { ModelBundle } from '../models';

export interface SeedResult {
  templates: number;
  components: number;
}

/** Idempotent seed: templates are matched by slug and components by key. */
export async function seedDatabase(models: ModelBundle): Promise<SeedResult> {
  let templates = 0;
  for (const template of officialTemplates) {
    const existing = await models.Template.findOne({ where: { slug: template.slug } });
    const payload = {
      slug: template.slug,
      name: template.name,
      description: template.description,
      category: template.category,
      tags: template.tags,
      accent: template.accent,
      config: template.config,
      isOfficial: true,
      author: BRAND.name,
    };
    if (existing) await existing.update(payload);
    else await models.Template.create(payload);
    templates += 1;
  }

  let components = 0;
  for (const definition of sectionList) {
    const existing = await models.Component.findOne({ where: { key: definition.meta.type } });
    const payload = {
      key: definition.meta.type,
      name: definition.meta.name,
      category: definition.meta.category,
      description: definition.meta.description,
      schema: { fields: definition.fields },
      defaultProps: definition.defaultProps as unknown as Record<string, unknown>,
      isOfficial: true,
      author: BRAND.name,
    };
    if (existing) await existing.update(payload);
    else await models.Component.create(payload);
    components += 1;
  }

  return { templates, components };
}
