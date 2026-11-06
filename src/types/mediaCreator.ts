import type { MediaItem } from '@/services/mediaService'

export type WatermarkPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'custom'

export interface MediaCreatorTemplate {
  id: number
  name: string
  width: number
  height: number
  watermark_media_id: number | null
  watermark_position: WatermarkPosition
  watermark_x: number | null
  watermark_y: number | null
  watermark_scale: number
  watermark_opacity: number
  margin: number
  is_active: boolean
  watermark?: Pick<MediaItem, 'id' | 'path' | 'originalName'> | null
  createdAt?: string
  updatedAt?: string
}

export interface MediaCreatorTemplateInput {
  name: string
  width: number
  height: number
  watermark_media_id: number | null
  watermark_position: WatermarkPosition
  watermark_x: number | null
  watermark_y: number | null
  watermark_scale: number
  watermark_opacity: number
  margin: number
  is_active: boolean
}

export interface MediaCreatorOutput {
  id: number
  project_id: number
  template_id: number | null
  media_id: number
  template_name: string
  width: number
  height: number
  file_size: number
  config: Record<string, unknown>
  media: MediaItem
  createdAt?: string
  warning?: string | null
}

export type ProjectStatus = 'draft' | 'done' | 'partial'

export interface MediaCreatorProject {
  id: number
  name: string
  source_media_id: number | null
  template_ids: number[]
  status: ProjectStatus
  created_by: number | null
  sourceMedia?: MediaItem | null
  outputs: MediaCreatorOutput[]
  createdAt?: string
  updatedAt?: string
}

export interface MediaCreatorProjectInput {
  name: string
  source_media_id: number
  template_ids: number[]
}

export interface Pagination {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface TemplateListResult {
  templates: MediaCreatorTemplate[]
  pagination: Pagination
}

export interface ProjectListResult {
  projects: MediaCreatorProject[]
  pagination: Pagination
}

export type GenerateStatus = 'processing' | 'done' | 'error'

export interface GenerateState {
  status: GenerateStatus
  message?: string
}
