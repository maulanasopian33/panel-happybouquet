export interface RegisterData {
  name: string
  email: string
  password: string
  role: string
  phone: string
  address: string
}

export interface LoginData {
    email: string
    password: string
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export const authService = {
  async register(data: RegisterData) {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        throw new Error('Registration failed')
      }

      return await response.json()
    } catch (error) {
        console.error('Registration error:', error)
      throw error
    }
  },

  async login(data: LoginData) {
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        })

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.message || 'Login failed')
        }

        const resData = await response.json();
        return resData.data; // { token, user }
    } catch (error) {
        console.error('Login error:', error)
        throw error
    }
  }
}
