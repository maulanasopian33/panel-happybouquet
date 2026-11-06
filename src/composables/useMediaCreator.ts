import { ref } from 'vue'
import { mediaCreatorService } from '@/services/mediaCreatorService'
import type {
  GenerateState,
  MediaCreatorOutput,
  MediaCreatorProject,
  MediaCreatorProjectInput,
  MediaCreatorTemplate,
  MediaCreatorTemplateInput,
  Pagination,
} from '@/types/mediaCreator'

const emptyPagination = (limit: number): Pagination => ({
  total: 0,
  page: 1,
  limit,
  totalPages: 0,
})

export function useMediaCreator() {
  const templates = ref<MediaCreatorTemplate[]>([])
  const projects = ref<MediaCreatorProject[]>([])
  const project = ref<MediaCreatorProject | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const generating = ref(false)
  const error = ref<string | null>(null)
  const templatePagination = ref<Pagination>(emptyPagination(50))
  const projectPagination = ref<Pagination>(emptyPagination(12))
  const generateState = ref<Record<number, GenerateState>>({})

  const fetchTemplates = async (params: { active?: boolean; page?: number; limit?: number } = {}) => {
    loading.value = true
    error.value = null
    try {
      const result = await mediaCreatorService.listTemplates(params)
      templates.value = result.templates
      templatePagination.value = result.pagination
    } catch (e: any) {
      error.value = e.message || 'Gagal memuat template'
    } finally {
      loading.value = false
    }
  }

  const saveTemplate = async (input: MediaCreatorTemplateInput, id?: number) => {
    saving.value = true
    error.value = null
    try {
      const result = id
        ? await mediaCreatorService.updateTemplate(id, input)
        : await mediaCreatorService.createTemplate(input)
      await fetchTemplates({ limit: 50 })
      return result
    } catch (e: any) {
      error.value = e.message || 'Gagal menyimpan template'
      throw e
    } finally {
      saving.value = false
    }
  }

  const toggleTemplate = async (template: MediaCreatorTemplate) => {
    error.value = null
    try {
      await mediaCreatorService.updateTemplate(template.id, { is_active: !template.is_active })
      await fetchTemplates({ limit: 50 })
    } catch (e: any) {
      error.value = e.message || 'Gagal mengubah status template'
      throw e
    }
  }

  const removeTemplate = async (id: number) => {
    saving.value = true
    error.value = null
    try {
      await mediaCreatorService.removeTemplate(id)
      await fetchTemplates({ limit: 50 })
    } catch (e: any) {
      error.value = e.message || 'Gagal menghapus template'
      throw e
    } finally {
      saving.value = false
    }
  }

  const fetchProjects = async (
    params: { page?: number; limit?: number; status?: string; q?: string } = {}
  ) => {
    loading.value = true
    error.value = null
    try {
      const result = await mediaCreatorService.listProjects(params)
      projects.value = result.projects
      projectPagination.value = result.pagination
    } catch (e: any) {
      error.value = e.message || 'Gagal memuat project'
    } finally {
      loading.value = false
    }
  }

  const fetchProject = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      project.value = await mediaCreatorService.getProject(id)
      return project.value
    } catch (e: any) {
      error.value = e.message || 'Gagal memuat project'
      return null
    } finally {
      loading.value = false
    }
  }

  const createProject = async (input: MediaCreatorProjectInput) => {
    saving.value = true
    error.value = null
    try {
      project.value = await mediaCreatorService.createProject(input)
      return project.value
    } catch (e: any) {
      error.value = e.message || 'Gagal menyimpan project'
      throw e
    } finally {
      saving.value = false
    }
  }

  const updateProject = async (id: number, input: Partial<MediaCreatorProjectInput>) => {
    saving.value = true
    error.value = null
    try {
      project.value = await mediaCreatorService.updateProject(id, input)
      return project.value
    } catch (e: any) {
      error.value = e.message || 'Gagal menyimpan project'
      throw e
    } finally {
      saving.value = false
    }
  }

  const removeProject = async (id: number) => {
    saving.value = true
    error.value = null
    try {
      await mediaCreatorService.removeProject(id)
      projects.value = projects.value.filter((p) => p.id !== id)
    } catch (e: any) {
      error.value = e.message || 'Gagal menghapus project'
      throw e
    } finally {
      saving.value = false
    }
  }

  // Generate berurutan: satu request per template agar ringan di server.
  const generateAll = async (projectId: number, templateIds: number[]) => {
    generating.value = true
    let success = 0
    let failed = 0

    for (const templateId of templateIds) {
      generateState.value[templateId] = { status: 'processing' }
      try {
        const output = await mediaCreatorService.generate(projectId, templateId)
        generateState.value[templateId] = {
          status: 'done',
          message: output.warning || undefined,
        }
        success++
      } catch (e: any) {
        generateState.value[templateId] = {
          status: 'error',
          message: e.message || 'Gagal generate',
        }
        failed++
      }
    }

    generating.value = false
    if (project.value?.id === projectId) {
      try {
        project.value = await mediaCreatorService.getProject(projectId)
      } catch (_) {
        // status akhir tidak kritis; kartu hasil sudah menampilkan hasil per template
      }
    }
    return { success, failed }
  }

  const removeOutput = async (projectId: number, outputId: number) => {
    saving.value = true
    error.value = null
    try {
      await mediaCreatorService.removeOutput(projectId, outputId)
      if (project.value?.id === projectId) {
        project.value = await mediaCreatorService.getProject(projectId)
      }
    } catch (e: any) {
      error.value = e.message || 'Gagal menghapus hasil'
      throw e
    } finally {
      saving.value = false
    }
  }

  const findOutput = (templateId: number): MediaCreatorOutput | undefined =>
    project.value?.outputs?.find((o) => Number(o.template_id) === Number(templateId))

  return {
    templates,
    projects,
    project,
    loading,
    saving,
    generating,
    error,
    templatePagination,
    projectPagination,
    generateState,
    fetchTemplates,
    saveTemplate,
    toggleTemplate,
    removeTemplate,
    fetchProjects,
    fetchProject,
    createProject,
    updateProject,
    removeProject,
    generateAll,
    removeOutput,
    findOutput,
  }
}
