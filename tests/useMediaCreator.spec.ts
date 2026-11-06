import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useMediaCreator } from '../src/composables/useMediaCreator'
import { mediaCreatorService } from '../src/services/mediaCreatorService'
import { logoOverlayStyle } from '../src/lib/mediaCreatorPreview'
import type { MediaCreatorProject } from '../src/types/mediaCreator'

vi.mock('../src/services/mediaCreatorService', () => ({
  mediaCreatorService: {
    generate: vi.fn(),
    getProject: vi.fn(),
  },
}))

const service = mediaCreatorService as unknown as {
  generate: ReturnType<typeof vi.fn>
  getProject: ReturnType<typeof vi.fn>
}

const baseProject: MediaCreatorProject = {
  id: 7,
  name: 'Promo Mawar',
  source_media_id: 3,
  template_ids: [1, 2, 3],
  status: 'draft',
  created_by: 1,
  outputs: [],
}

describe('useMediaCreator', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('generateAll berjalan berurutan dan mengisolasi kegagalan per template', async () => {
    const order: number[] = []
    service.generate.mockImplementation(async (_projectId: number, templateId: number) => {
      order.push(templateId)
      if (templateId === 2) throw new Error('Render gagal')
      return { id: templateId, template_id: templateId, warning: templateId === 3 ? 'Logo tidak ditemukan' : null }
    })
    service.getProject.mockResolvedValue({
      ...baseProject,
      status: 'partial',
      outputs: [{ id: 1, template_id: 1 }, { id: 3, template_id: 3 }],
    })

    const { project, generateState, generating, generateAll } = useMediaCreator()
    project.value = { ...baseProject }

    const result = await generateAll(7, [1, 2, 3])

    expect(order).toEqual([1, 2, 3])
    expect(result).toEqual({ success: 2, failed: 1 })
    expect(generating.value).toBe(false)
    expect(generateState.value[1].status).toBe('done')
    expect(generateState.value[2]).toEqual({ status: 'error', message: 'Render gagal' })
    expect(generateState.value[3].message).toBe('Logo tidak ditemukan')
    expect(project.value?.status).toBe('partial')
    expect(project.value?.outputs).toHaveLength(2)
  })

  it('generateAll menandai generating selama proses', async () => {
    let resolveGenerate: (value: unknown) => void = () => {}
    service.generate.mockImplementation(
      () => new Promise((resolve) => { resolveGenerate = resolve })
    )
    service.getProject.mockResolvedValue(baseProject)

    const { generating, generateAll } = useMediaCreator()
    const running = generateAll(7, [1])
    expect(generating.value).toBe(true)

    resolveGenerate({ id: 1, template_id: 1 })
    await running
    expect(generating.value).toBe(false)
  })
})

describe('logoOverlayStyle', () => {
  const base = {
    width: 1080,
    height: 1080,
    watermark_x: 50,
    watermark_y: 90,
    watermark_scale: 20,
    watermark_opacity: 80,
    margin: 32,
  }

  it('menempatkan logo di kanan bawah sesuai margin', () => {
    const style = logoOverlayStyle({ ...base, watermark_position: 'bottom-right' })
    expect(style.width).toBe('20%')
    expect(style.opacity).toBe('0.8')
    expect(parseFloat(style.right)).toBeCloseTo(2.96, 1)
    expect(parseFloat(style.bottom)).toBeCloseTo(2.96, 1)
    expect(style.left).toBeUndefined()
  })

  it('menghitung custom dari persen ruang sisa', () => {
    const style = logoOverlayStyle(
      {
        ...base,
        width: 1080,
        height: 1350,
        watermark_scale: 18,
        watermark_x: 50,
        watermark_y: 90,
        watermark_position: 'custom',
      },
      2
    )

    // height logo = 18% * (1080/1350) / 2 = 7.2% kanvas
    expect(style.left).toBe('41%')
    expect(style.top).toBe('83.52%')
    expect(style.width).toBe('18%')
  })
})
