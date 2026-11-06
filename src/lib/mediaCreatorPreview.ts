import type { MediaCreatorTemplate, WatermarkPosition } from '@/types/mediaCreator'

export const POSITION_OPTIONS: { value: WatermarkPosition; label: string }[] = [
  { value: 'top-left', label: 'Kiri Atas' },
  { value: 'top-center', label: 'Tengah Atas' },
  { value: 'top-right', label: 'Kanan Atas' },
  { value: 'middle-left', label: 'Kiri Tengah' },
  { value: 'center', label: 'Tengah' },
  { value: 'middle-right', label: 'Kanan Tengah' },
  { value: 'bottom-left', label: 'Kiri Bawah' },
  { value: 'bottom-center', label: 'Tengah Bawah' },
  { value: 'bottom-right', label: 'Kanan Bawah' },
  { value: 'custom', label: 'Custom' },
]

type PreviewTemplate = Pick<
  MediaCreatorTemplate,
  | 'width'
  | 'height'
  | 'watermark_position'
  | 'watermark_x'
  | 'watermark_y'
  | 'watermark_scale'
  | 'watermark_opacity'
  | 'margin'
>

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * Posisi logo untuk preview di browser (persen kanvas).
 * Harus sama dengan geometri server: margin dari tepi, custom = persen ruang sisa.
 */
export function logoOverlayStyle(
  template: PreviewTemplate,
  logoAspect = 1
): Record<string, string> {
  const width = Math.max(1, Number(template.width) || 1)
  const height = Math.max(1, Number(template.height) || 1)
  const scale = clamp(Number(template.watermark_scale) || 18, 5, 100)
  const heightPct = clamp((scale * (width / height)) / (logoAspect || 1), 1, 100)
  const mx = Math.min((Number(template.margin) || 0) / width * 100, 100 - scale)
  const my = Math.min((Number(template.margin) || 0) / height * 100, 100 - heightPct)
  const midX = (100 - scale) / 2
  const midY = (100 - heightPct) / 2

  const positions: Record<Exclude<WatermarkPosition, 'custom'>, Record<string, number>> = {
    'top-left': { left: mx, top: my },
    'top-center': { left: midX, top: my },
    'top-right': { right: mx, top: my },
    'middle-left': { left: mx, top: midY },
    center: { left: midX, top: midY },
    'middle-right': { right: mx, top: midY },
    'bottom-left': { left: mx, bottom: my },
    'bottom-center': { left: midX, bottom: my },
    'bottom-right': { right: mx, bottom: my },
  }

  const style: Record<string, string> = {
    width: `${scale}%`,
    opacity: String(clamp(Number(template.watermark_opacity ?? 80), 0, 100) / 100),
  }

  if (template.watermark_position === 'custom') {
    const x = clamp(Number(template.watermark_x ?? 50), 0, 100)
    const y = clamp(Number(template.watermark_y ?? 90), 0, 100)
    style.left = `${(x * (100 - scale)) / 100}%`
    style.top = `${(y * (100 - heightPct)) / 100}%`
  } else {
    const pos = positions[template.watermark_position] || positions['bottom-right']
    for (const [key, value] of Object.entries(pos)) {
      style[key] = `${value}%`
    }
  }

  return style
}
