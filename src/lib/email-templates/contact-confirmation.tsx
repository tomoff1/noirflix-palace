import * as React from 'react'
import {
  Body, Container, Head, Heading, Html, Preview, Section, Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  subject?: string
  message?: string
}

const Email = ({ name = '', subject = '', message = '' }: Props) => (
  <Html lang="fr">
    <Head />
    <Preview>On a bien reçu ton message NoirFlix ✨</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Merci {name || 'à toi'} 🎬</Heading>
        <Text style={p}>
          On a bien reçu ton message sur <strong>NoirFlix</strong>. Notre équipe revient vers toi
          rapidement (généralement sous 24-48h) à cette adresse email.
        </Text>
        <Section style={card}>
          <Text style={label}>Ton sujet</Text>
          <Text style={value}>{subject || '(sans sujet)'}</Text>
          <Text style={label}>Ton message</Text>
          <Text style={{ ...value, whiteSpace: 'pre-wrap' }}>{message}</Text>
        </Section>
        <Text style={p}>
          En attendant, jette un œil à notre <a href="https://noirflixhub.life/browse" style={link}>catalogue</a>
          {' '}ou rejoins la <a href="https://noirflixhub.life/communaute" style={link}>communauté</a>.
        </Text>
        <Text style={footer}>L'équipe NoirFlix · contact@noirflixhub.life</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: 'On a bien reçu ton message — NoirFlix 🎬',
  displayName: 'Contact — confirmation utilisateur',
  previewData: { name: 'Alex', subject: 'Code Netflix', message: 'Salut !' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', padding: '20px 0' }
const container = { maxWidth: '560px', margin: '0 auto', padding: '0 24px' }
const h1 = { color: '#0f172a', fontSize: '24px', margin: '0 0 16px' }
const p = { color: '#334155', fontSize: '15px', lineHeight: '1.6', margin: '0 0 16px' }
const card = { background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 20px', margin: '0 0 16px' }
const label = { color: '#64748b', fontSize: '12px', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: '12px 0 4px' }
const value = { color: '#0f172a', fontSize: '14px', margin: '0' }
const link = { color: '#ec4899', textDecoration: 'underline' }
const footer = { color: '#94a3b8', fontSize: '12px', marginTop: '24px', textAlign: 'center' as const }
