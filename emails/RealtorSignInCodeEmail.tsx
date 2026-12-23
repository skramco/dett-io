import { Body, Container, Head, Html, Preview, Section, Text } from '@react-email/components';

interface RealtorSignInCodeEmailProps {
  code: string;
}

export default function RealtorSignInCodeEmail({ code }: RealtorSignInCodeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your Dett sign-in code expires in 10 minutes.</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={wordmark}>dett.io</Text>
          <Text style={heading}>Your sign-in code</Text>
          <Text style={copy}>Use this code to see how loan officers are promoting your listings on Dett. Listing insights are free for listing agents.</Text>
          <Section style={codeBox}>
            <Text style={codeText}>{code}</Text>
          </Section>
          <Text style={copy}>It expires in 10 minutes. If you did not ask for it, you can ignore this email.</Text>
          <Text style={fine}>
            Dett.io is a DBA of Knowe LLC and is not a lender. Listing insights are not offered in exchange for referrals.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: '#f8fafc',
  fontFamily: 'Arial, Helvetica, sans-serif',
  margin: '0',
  padding: '24px 0',
};

const container = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  margin: '0 auto',
  maxWidth: '480px',
  padding: '32px 28px',
};

const wordmark = {
  color: '#196bc0',
  fontSize: '14px',
  fontWeight: '700' as const,
  letterSpacing: '0.08em',
  margin: '0 0 16px',
  textTransform: 'uppercase' as const,
};

const heading = {
  color: '#0f172a',
  fontSize: '22px',
  fontWeight: '700' as const,
  margin: '0 0 8px',
};

const copy = {
  color: '#334155',
  fontSize: '15px',
  lineHeight: '22px',
  margin: '0 0 16px',
};

const codeBox = {
  backgroundColor: '#f1f5f9',
  borderRadius: '8px',
  margin: '0 0 16px',
  padding: '16px',
  textAlign: 'center' as const,
};

const codeText = {
  color: '#0f172a',
  fontSize: '32px',
  fontWeight: '700' as const,
  letterSpacing: '0.3em',
  margin: '0',
};

const fine = {
  color: '#64748b',
  fontSize: '13px',
  lineHeight: '18px',
  margin: '8px 0 0',
};
