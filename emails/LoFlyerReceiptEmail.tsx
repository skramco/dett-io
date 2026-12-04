import { Body, Container, Head, Html, Preview, Text } from '@react-email/components';

interface LoFlyerReceiptEmailProps {
  amount: string;
  address: string;
  days: number;
}

export default function LoFlyerReceiptEmail({ amount, address, days }: LoFlyerReceiptEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>{`Receipt: ${amount} for a Dett.io property flyer.`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={wordmark}>dett.io</Text>
          <Text style={heading}>Flyer receipt</Text>
          <Text style={copy}>
            We charged {amount} to the card on file for your property flyer at {address}.
          </Text>
          <Text style={copy}>The flyer stays live for {days} days, then its link opens your main page.</Text>
          <Text style={fine}>Dett.io is not a lender. This message is a receipt, not a commitment to lend.</Text>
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
  padding: '28px 24px',
};

const wordmark = {
  color: '#64748b',
  fontSize: '13px',
  fontWeight: '700' as const,
  letterSpacing: '0.04em',
  margin: '0 0 12px',
};

const heading = {
  color: '#0f172a',
  fontSize: '22px',
  fontWeight: '700' as const,
  margin: '0 0 12px',
};

const copy = {
  color: '#334155',
  fontSize: '15px',
  lineHeight: '1.5',
  margin: '0 0 12px',
};

const fine = {
  color: '#64748b',
  fontSize: '13px',
  lineHeight: '1.5',
  margin: '16px 0 0',
};
