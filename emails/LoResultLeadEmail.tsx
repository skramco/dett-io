import { Body, Container, Head, Html, Preview, Text } from '@react-email/components';

interface LoResultLeadEmailProps {
  loName: string;
  visitorName: string;
  visitorEmail: string;
  visitorPhone: string | null;
  summary: string;
  resultUrl: string;
  consentText: string;
}

export default function LoResultLeadEmail({
  loName,
  visitorName,
  visitorEmail,
  visitorPhone,
  summary,
  resultUrl,
  consentText,
}: LoResultLeadEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>A visitor asked you to see their calculator estimates.</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={wordmark}>dett.io</Text>
          <Text style={heading}>A visitor shared calculator estimates</Text>
          <Text style={copy}>
            {loName}, someone asked to send you these calculator estimates. This is not an application.
          </Text>
          <Text style={copy}>{summary}</Text>
          <Text style={copy}>
            <a href={resultUrl}>{resultUrl}</a>
          </Text>
          <Text style={copy}>
            {visitorName}
            <br />
            {visitorEmail}
            {visitorPhone ? (
              <>
                <br />
                {visitorPhone}
              </>
            ) : null}
          </Text>
          <Text style={fine}>{consentText}</Text>
          <Text style={fine}>
            Dett.io is not a lender. This message is not a commitment to lend. No further messages are sent from Dett.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: '#f6f7f9',
  fontFamily: 'Arial, Helvetica, sans-serif',
  margin: '0',
  padding: '24px 0',
};

const container = {
  backgroundColor: '#ffffff',
  border: '1px solid #e6e8ee',
  borderRadius: '12px',
  margin: '0 auto',
  maxWidth: '480px',
  padding: '28px 24px',
};

const wordmark = {
  color: '#5a616c',
  fontSize: '13px',
  fontWeight: 700,
  margin: '0 0 16px',
};

const heading = {
  color: '#0b0d12',
  fontSize: '20px',
  fontWeight: 700,
  lineHeight: '1.3',
  margin: '0 0 12px',
};

const copy = {
  color: '#232326',
  fontSize: '15px',
  lineHeight: '1.5',
  margin: '0 0 12px',
};

const fine = {
  color: '#5a616c',
  fontSize: '12px',
  lineHeight: '1.5',
  margin: '16px 0 0',
};
