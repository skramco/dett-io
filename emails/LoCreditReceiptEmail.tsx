import { Body, Container, Head, Html, Preview, Text } from '@react-email/components';

interface LoCreditReceiptEmailProps {
  amount: string;
}

export default function LoCreditReceiptEmail({ amount }: LoCreditReceiptEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>{`Receipt: ${amount} in Dett.io property page credits.`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={wordmark}>dett.io</Text>
          <Text style={heading}>Credit receipt</Text>
          <Text style={copy}>
            We added {amount} in property page credits to your Dett.io account and charged the card on file.
          </Text>
          <Text style={copy}>Credits stay on the account. They are not refunded if you cancel.</Text>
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
