import { Body, Container, Head, Html, Preview, Text } from '@react-email/components';

interface CallRequestEmailProps {
  /** Who the email is to: the LO or the listing agent. */
  recipientName: string;
  visitorName: string;
  /** Formatted, e.g. "(555) 123-4567". */
  visitorPhone: string;
  /** "your flyer for 12 Oak St" or "your Dett page". */
  source: string;
  pageUrl: string;
  consentText: string;
}

export default function CallRequestEmail({
  recipientName,
  visitorName,
  visitorPhone,
  source,
  pageUrl,
  consentText,
}: CallRequestEmailProps) {
  const telHref = `tel:+1${visitorPhone.replace(/\D/g, '')}`;
  return (
    <Html>
      <Head />
      <Preview>{`${visitorName} asked you to call them at ${visitorPhone}.`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={wordmark}>dett.io</Text>
          <Text style={heading}>Please call {visitorName}</Text>
          <Text style={copy}>
            {recipientName}, {visitorName} was on {source} from a computer and asked you to call them back.
          </Text>
          <Text style={phone}>
            <a href={telHref} style={phoneLink}>
              {visitorPhone}
            </a>
          </Text>
          <Text style={copy}>
            They were looking at: <a href={pageUrl}>{pageUrl}</a>
          </Text>
          <Text style={fine}>{consentText}</Text>
          <Text style={fine}>
            Dett.io is not a lender. This message is not a commitment to lend. Dett sends this request once and does not
            contact the visitor.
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

const phone = {
  fontSize: '26px',
  fontWeight: 700,
  margin: '4px 0 16px',
};

const phoneLink = {
  color: '#0b0d12',
  textDecoration: 'none',
};

const fine = {
  color: '#5a616c',
  fontSize: '12px',
  lineHeight: '1.5',
  margin: '16px 0 0',
};
