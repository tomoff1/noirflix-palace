import type { ComponentType } from 'react'
import { template as contactRequestTemplate } from './contact-request'
import { template as contactConfirmationTemplate } from './contact-confirmation'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  'contact-request': contactRequestTemplate,
  'contact-confirmation': contactConfirmationTemplate,
}
