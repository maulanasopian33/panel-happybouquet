export interface User {
  id: string
  name: string
  email: string
  role: string
  phone: string
  address: string
  createdAt: string
  updatedAt?: string
}

export type UserInput = Omit<User, 'id' | 'createdAt' | 'updatedAt'> & {
  password?: string
}
