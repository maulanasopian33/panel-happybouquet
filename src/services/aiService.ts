import { apiJson } from '@/lib/apiFetch'

export interface AiStatus {
  configured: boolean
  model: string
  models?: string[]
}

export interface AiUsage {
  promptTokens: number
  candidateTokens: number
  totalTokens: number
}

export interface AiResult {
  text: string
  json?: any
  model: string
  finishReason?: string | null
  usage: AiUsage
  latencyMs: number
}

export interface AiGeneratePayload {
  prompt: string
  model?: string
  systemInstruction?: string
  temperature?: number
  maxOutputTokens?: number
  json?: boolean
  timeoutMs?: number
}

export interface AiChatPayload {
  messages: Array<{ role: 'user' | 'model' | 'assistant'; text: string }>
  model?: string
  systemInstruction?: string
  temperature?: number
  maxOutputTokens?: number
  json?: boolean
}

const read = async (response: Response): Promise<AiResult> => {
  const data = await response.json()
  if (!data.status) throw new Error(data.message)
  return data.data
}

export const aiService = {
  async status(): Promise<AiStatus> {
    const res = await apiJson('/ai/status')
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async generate(payload: AiGeneratePayload): Promise<AiResult> {
    return read(
      await apiJson('/ai/generate', { method: 'POST', body: JSON.stringify(payload) })
    )
  },

  async chat(payload: AiChatPayload): Promise<AiResult> {
    return read(
      await apiJson('/ai/chat', { method: 'POST', body: JSON.stringify(payload) })
    )
  }
}
