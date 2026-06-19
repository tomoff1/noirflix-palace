import * as React from 'react'
import {
  Body, Container, Head, Heading, Html, Preview, Section, Text, Hr,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  email?: string
  subject?: string
  message?: string
  category?: string
}

const Email = ({ name = 'Anonyme', email = '', subject = '', message = '', category = 'Général' }: Props) => (
  <Html lang="fr">
    <Head />
    <Preview>Nouveau message NoirFlix de {name}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>📩 Nouveau message — NoirFlix</Heading>
        <Section style={card}>
          <Text style={label}>De</Text>
          <Text style={value}>{name} &lt;{email}&gt;</Text>
          <Hr style={hr} />
          <Text style={label}>Catégorie</Text>
          <Text style={value}>{category}</Text>
          <Hr style={hr} />
          <Text style={label}>Sujet</Text>
          <Text style={value}>{subject || '(sans sujet)'}</Text>
          <Hr style={hr} />
          <Text style={label}>Message</Text>
          <Text style={{ ...value, whiteSpace: 'pre-wrap' }}>{message}</Text>
        </Section>
        <Text style={footer}>Réponds directement à cet email pour répondre à l'utilisateur.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `[NoirFlix] ${d.category || 'Contact'} — ${d.subject || 'Nouveau message'}`,
  displayName: 'Contact — notification interne',
  to: 'contact@noirflixhub.life',
  previewData: { name: 'Alex', email: 'alex@example.com', subject: 'Code Netflix', message: 'Salut !', category: 'Demande de code' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', padding: '20px 0' }
const container = { maxWidth: '560px', margin: '0 auto', padding: '0 24px' }
const h1 = { color: '#0f172a', fontSize: '22px', margin: '0 0 16px' }
const card = { background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px' }
const label = { color: '#64748b', fontSize: '12px', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: '0 0 4px' }
const value = { color: '#0f172a', fontSize: '14px', margin: '0 0 4px' }
const hr = { borderColor: '#e2e8f0', margin: '12px 0' }
const footer = { color: '#94a3b8', fontSize: '12px', marginTop: '16px', textAlign: 'center' as const }
