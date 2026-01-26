import type { User, UserInput } from '@/types/user'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const ENDPOINT = `${API_URL}/admins`

export const userService = {
  async getUsers(search?: string): Promise<User[]> {
    try {
      const url = new URL(ENDPOINT)
      if (search) {
        url.searchParams.append('search', search)
      }
      const response = await fetch(url.toString())
      if (!response.ok) throw new Error('Failed to fetch users')
      return await response.json()
    } catch (error) {
      console.error('Get users error:', error)
      throw error
    }
  },

  async getUser(id: string): Promise<User> {
    try {
      const response = await fetch(`${ENDPOINT}/${id}`)
      if (!response.ok) throw new Error('Failed to fetch user')
      return await response.json()
    } catch (error) {
      console.error('Get user error:', error)
      throw error
    }
  },

  async createUser(data: UserInput): Promise<User> {
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!response.ok) throw new Error('Failed to create user')
      return await response.json()
    } catch (error) {
      console.error('Create user error:', error)
      throw error
    }
  },

  async updateUser(id: string, data: Partial<UserInput>): Promise<User> {
    try {
      const response = await fetch(`${ENDPOINT}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!response.ok) throw new Error('Failed to update user')
      return await response.json()
    } catch (error) {
      console.error('Update user error:', error)
      throw error
    }
  },

  async deleteUser(id: string): Promise<void> {
    try {
      const response = await fetch(`${ENDPOINT}/${id}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Failed to delete user')
    } catch (error) {
      console.error('Delete user error:', error)
      throw error
    }
  },
}
