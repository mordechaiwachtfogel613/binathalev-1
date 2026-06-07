/**
 * Contact form API
 */
import api from './client'

export interface ContactFormPayload {
  first_name: string
  last_name: string
  email: string
  mobile: string
  subject: string
  message: string
}

export interface ContactFormResponse {
  success: boolean
  message: string
}

export async function submitContactForm(payload: ContactFormPayload): Promise<ContactFormResponse> {
  const response = await api.post<ContactFormResponse>('/contact', payload)
  return response.data
}
