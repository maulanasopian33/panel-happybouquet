import type { User, UserInput } from '@/types/user'
import { apiJson } from '@/lib/apiFetch'

const ENDPOINT = '/admins'

export const userService = {
  async getUsers(search?: string): Promise<User[]> {
    try {
      const qs = search ? `?search=${encodeURIComponent(search)}` : ''
      const response = await apiJson(`${ENDPOINT}${qs}`)
      if (!response.ok) throw new Error('Failed to fetch users')
      const result = await response.json()
      return result.data || result
    } catch (error) {
      console.error('Get users error:', error)
      throw error
    }
  },

  async getUser(id: string): Promise<User> {
    try {
      const response = await apiJson(`${ENDPOINT}/${id}`)
      if (!response.ok) throw new Error('Failed to fetch user')
      const result = await response.json()
      return result.data || result
    } catch (error) {
      console.error('Get user error:', error)
      throw error
    }
  },

  async createUser(data: UserInput): Promise<User> {
    try {
      const response = await apiJson(ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(data),
      })
      if (!response.ok) throw new Error('Failed to create user')
      const result = await response.json()
      return result.data || result
    } catch (error) {
      console.error('Create user error:', error)
      throw error
    }
  },

  async updateUser(id: string, data: Partial<UserInput>): Promise<User> {
    try {
      const payload = { ...data }
      if (!payload.password) delete payload.password
      const response = await apiJson(`${ENDPOINT}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      if (!response.ok) throw new Error('Failed to update user')
      const result = await response.json()
      return result.data || result
    } catch (error) {
      console.error('Update user error:', error)
      throw error
    }
  },

  async deleteUser(id: string): Promise<void> {
    try {
      const response = await apiJson(`${ENDPOINT}/${id}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Failed to delete user')
    } catch (error) {
      console.error('Delete user error:', error)
      throw error
    }
  },
}
