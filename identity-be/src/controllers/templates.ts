import type { Request, Response } from 'express';
import { officialTemplates } from '@profileforge/component-library';
import { BRAND, type TemplateDTO } from '@profileforge/shared';
import type { AppContext } from '../context';
import { asyncHandler } from '../utils/async-handler';
import { ApiError } from '../utils/errors';
import { toTemplateDTO } from '../utils/serializers';
import { logControllerError, toErrorResponse } from '../utils/http';

function fallbackTemplates(): TemplateDTO[] {
  return officialTemplates.map((template) => ({
    id: `official-${template.slug}`,
    slug: template.slug,
    name: template.name,
    description: template.description,
    category: template.category,
    tags: template.tags,
    accent: template.accent,
    sections: template.config.sections.map((section) => section.type),
    isOfficial: true,
    author: BRAND.name,
    config: template.config,
  }));
}

export function createTemplateControllers(context: AppContext) {
  const { models } = context;

  // desc: list every official template, falling back to the bundled catalog
  // method: GET
  // route: /api/templates
  // access: Public
  const listTemplates = asyncHandler(async (_req: Request, res: Response) => {
    try {
      const templates = await models.Template.findAll({ order: [['name', 'ASC']] });
      return res.status(200).json({
        templates: templates.length > 0 ? templates.map(toTemplateDTO) : fallbackTemplates(),
      });
    } catch (error) {
      logControllerError('GET /api/templates', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: read one template by slug
  // method: GET
  // route: /api/templates/:slug
  // access: Public
  const getTemplate = asyncHandler(async (req: Request, res: Response) => {
    try {
      const slug = String(req.params.slug ?? '');
      const template = await models.Template.findOne({ where: { slug } });

      if (!template) {
        const fallback = fallbackTemplates().find((entry) => entry.slug === slug);
        if (!fallback) throw ApiError.notFound('Template not found.');
        return res.status(200).json({ template: fallback });
      }

      return res.status(200).json({ template: toTemplateDTO(template) });
    } catch (error) {
      logControllerError('GET /api/templates/:slug', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  return { listTemplates, getTemplate };
}
