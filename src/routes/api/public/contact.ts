import * as React from 'react'
import { render } from '@react-email/components'
import { createClient } from '@supabase/supabase-js'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { TEMPLATES } from '@/lib/email-templates/registry'

const SITE_NAME = 'NoirFlix'
const SENDER_DOMAIN = 'notify.noirflixhub.life'
const FROM_DOMAIN = 'noirflixhub.life'

const ContactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(5).max(4000),
  category: z.string().trim().max(60).optional(),
  website: z.string().max(0).optional(), // honeypot
})

function genId() {
  return crypto.randomUUID()
}

async function enqueue(
  supabase: ReturnType<typeof createClient>,
  templateName: string,
  to: string,
  data: Record<string, any>,
  replyTo?: string,
) {
  const tpl = TEMPLATES[templateName]
  if (!tpl) throw new Error(`Template ${templateName} missing`)
  const element = React.createElement(tpl.component, data)
  const html = await render(element)
  const text = await render(element, { plainText: true })
  const subject = typeof tpl.subject === 'function' ? tpl.subject(data) : tpl.subject
  const messageId = genId()

  await supabase.from('email_send_log').insert({
    message_id: messageId,
    template_name: templateName,
    recipient_email: to,
    status: 'pending',
  })

  const payload: Record<string, any> = {
    message_id: messageId,
    to,
    from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
    sender_domain: SENDER_DOMAIN,
    subject,
    html,
    text,
    purpose: 'transactional',
    label: templateName,
    idempotency_key: messageId,
    queued_at: new Date().toISOString(),
  }
  if (replyTo) payload.reply_to = replyTo

  const { error } = await supabase.rpc('enqueue_email', {
    queue_name: 'transactional_emails',
    payload,
  })
  if (error) throw error
}

export const Route = createFileRoute('/api/public/contact')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = process.env.SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL
        const key = process.env.SUPABASE_SERVICE_ROLE_KEY
        if (!url || !key) {
          return Response.json({ error: 'Server misconfigured' }, { status: 500 })
        }

        let body: unknown
        try { body = await request.json() } catch {
          return Response.json({ error: 'Invalid JSON' }, { status: 400 })
        }

        const parsed = ContactSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
        }
        // honeypot: silently accept but do nothing
        if (parsed.data.website) return Response.json({ success: true })

        const { name, email, subject, message, category } = parsed.data
        const supabase = createClient(url, key)

        try {
          // Notify the site owner
          await enqueue(
            supabase,
            'contact-request',
            'contact@noirflixhub.life',
            { name, email, subject, message, category: category || 'Général' },
            email,
          )
          // Confirm to the user (best-effort — don't fail if confirmation enqueue fails)
          try {
            await enqueue(supabase, 'contact-confirmation', email, { name, subject, message })
          } catch (e) {
            console.error('Confirmation enqueue failed', e)
          }
        } catch (e) {
          console.error('Contact enqueue failed', e)
          return Response.json({ error: 'Failed to send' }, { status: 500 })
        }

        return Response.json({ success: true })
      },
    },
  },
})
