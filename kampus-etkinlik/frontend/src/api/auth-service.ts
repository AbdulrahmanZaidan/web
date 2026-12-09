import type { User } from '../types/user'
import { api } from './client'

export interface LoginResponse {
  token: string
  user: User
}

export async function register(name: string, email: string, password: string): Promise<User> {
  const response = await api.post<User>('/auth/register', { name, email, password })
  return response.data
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>('/auth/login', { email, password })
  return response.data
}

// Token interceptor ile eklenir: GET /auth/me
export async function getCurrentUser(): Promise<User> {
  const response = await api.get<User>('/auth/me')
  return response.data
}
