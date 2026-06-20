import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
  token?: string
}

export const SignupEmail = ({
  siteName,
  siteUrl,
  recipient,
  confirmationUrl,
  token,
}: SignupEmailProps) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>{token ? `Code ${siteName} : ${token}` : `Confirme ton email ${siteName}`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={brandHeader}>
          <Text style={logoMark}>N</Text>
          <Text style={brandName}>{siteName}</Text>
        </Section>
        <Heading style={h1}>Vérifie ton email</Heading>
        <Text style={text}>
          Bienvenue sur{' '}
          <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>{' '}! Pour sécuriser ton compte ({recipient}), saisis exactement le code ci-dessous sur la page d'inscription.
        </Text>

        {token ? (
          <Section style={codeBox}>
            <Text style={codeText}>{token}</Text>
            <Text style={codeHint}>Ce code expire dans 60 minutes.</Text>
          </Section>
        ) : null}

        <Text style={text}>Si le code ne passe pas, utilise le bouton sécurisé :</Text>
        <Button style={button} href={confirmationUrl}>
          Confirmer mon email
        </Button>

        <Text style={footer}>
          Si tu n'as pas créé de compte, ignore ce message.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default SignupEmail

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = {
  backgroundColor: '#0b0b12',
  borderRadius: '18px',
  padding: '28px',
  margin: '24px auto',
  border: '1px solid #242434',
}
const brandHeader = { textAlign: 'center' as const, margin: '0 0 24px' }
const logoMark = {
  display: 'inline-block',
  width: '46px',
  height: '46px',
  lineHeight: '46px',
  borderRadius: '14px',
  background: 'linear-gradient(135deg, #a855f7, #ef4444)',
  color: '#ffffff',
  fontSize: '24px',
  fontWeight: 'bold' as const,
  margin: '0 auto 10px',
}
const brandName = {
  color: '#ffffff',
  fontSize: '26px',
  fontWeight: 'bold' as const,
  letterSpacing: '1px',
  margin: 0,
}
const h1 = {
  fontSize: '24px',
  fontWeight: 'bold' as const,
  color: '#ffffff',
  margin: '0 0 18px',
}
const text = {
  fontSize: '14px',
  color: '#cbd5e1',
  lineHeight: '1.5',
  margin: '0 0 20px',
}
const link = { color: '#ffffff', textDecoration: 'underline' }
const codeBox = {
  background: '#151521',
  border: '1px solid #a855f7',
  borderRadius: '16px',
  padding: '20px',
  textAlign: 'center' as const,
  margin: '0 0 25px',
}
const codeText = {
  fontSize: '32px',
  fontWeight: 'bold' as const,
  letterSpacing: '6px',
  color: '#ffffff',
  margin: '0 0 8px',
  fontFamily: 'monospace',
}
const codeHint = {
  fontSize: '12px',
  color: '#94a3b8',
  margin: 0,
}
const button = {
  backgroundColor: '#a855f7',
  color: '#ffffff',
  fontSize: '14px',
  borderRadius: '8px',
  padding: '12px 20px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#64748b', margin: '30px 0 0' }
