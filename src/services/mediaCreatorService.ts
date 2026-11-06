import { apiJson } from '@/lib/apiFetch'
import type {
  MediaCreatorOutput,
  MediaCreatorProject,
  MediaCreatorProjectInput,
  MediaCreatorTemplate,
  MediaCreatorTemplateInput,
  Pagination,
  ProjectListResult,
  TemplateListResult,
} from '@/types/mediaCreator'

async function unwrap<T>(res: Response): Promise<T> {
  const data = await res.json()
  if (!data.status) throw new Error(data.message || 'Permintaan gagal')
  return data.data as T
}

const query = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export const mediaCreatorService = {
  // ── Template ──
  listTemplates(params: { active?: boolean; page?: number; limit?: number } = {}) {
    const qs = query({
      active: params.active === undefined ? undefined : String(params.active),
      page: params.page,
      limit: params.limit,
    })
    return apiJson(`/media-creator/templates${qs}`)
      .then((res) => unwrap<TemplateListResult>(res))
  },

  // API belum punya endpoint detail template; ambil dari daftar.
  async getTemplate(id: number) {
    const result = await mediaCreatorService.listTemplates({ page: 1, limit: 50 })
    return result.templates.find((t) => t.id === id) || null
  },

  createTemplate(input: MediaCreatorTemplateInput) {
    return apiJson('/media-creator/templates', {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((res) => unwrap<MediaCreatorTemplate>(res))
  },

  updateTemplate(id: number, input: Partial<MediaCreatorTemplateInput>) {
    return apiJson(`/media-creator/templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }).then((res) => unwrap<MediaCreatorTemplate>(res))
  },

  removeTemplate(id: number) {
    return apiJson(`/media-creator/templates/${id}`, { method: 'DELETE' })
      .then((res) => unwrap<null>(res))
  },

  // ── Project ──
  listProjects(params: { page?: number; limit?: number; status?: string; q?: string } = {}) {
    const qs = query({
      page: params.page,
      limit: params.limit,
      status: params.status,
      q: params.q,
    })
    return apiJson(`/media-creator/projects${qs}`)
      .then((res) => unwrap<ProjectListResult>(res))
  },

  getProject(id: number) {
    return apiJson(`/media-creator/projects/${id}`)
      .then((res) => unwrap<MediaCreatorProject>(res))
  },

  createProject(input: MediaCreatorProjectInput) {
    return apiJson('/media-creator/projects', {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((res) => unwrap<MediaCreatorProject>(res))
  },

  updateProject(id: number, input: Partial<MediaCreatorProjectInput>) {
    return apiJson(`/media-creator/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }).then((res) => unwrap<MediaCreatorProject>(res))
  },

  removeProject(id: number) {
    return apiJson(`/media-creator/projects/${id}`, { method: 'DELETE' })
      .then((res) => unwrap<null>(res))
  },

  generate(projectId: number, templateId: number) {
    return apiJson(`/media-creator/projects/${projectId}/generate`, {
      method: 'POST',
      body: JSON.stringify({ template_id: templateId }),
    }).then((res) => unwrap<MediaCreatorOutput>(res))
  },

  removeOutput(projectId: number, outputId: number) {
    return apiJson(`/media-creator/projects/${projectId}/outputs/${outputId}`, {
      method: 'DELETE',
    }).then((res) => unwrap<null>(res))
  },
}

export type { Pagination }
