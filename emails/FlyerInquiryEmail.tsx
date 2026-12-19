import { Body, Button, Container, Head, Html, Img, Preview, Section, Text } from '@react-email/components';

export interface FlyerInquiryEmailProps {
  /** Who the email is to. */
  audience: 'lo' | 'realtor';
  recipientName: string;
  address: string;
  visitorName: string;
  visitorEmail: string;
  /** Formatted, e.g. "(555) 123-4567", or null. */
  visitorPhone: string | null;
  message: string;
  pageUrl: string;
  /** The loan officer's brand, used on both emails. */
  brandColor: string;
  brandOn: string;
  logoUrl: string | null;
  loName: string;
  loLine: string;
  loContact: string;
  complianceLine: string;
}

/**
 * A buyer's message from the Email popup on a live flyer, in the loan
 * officer's brand. To the listing agent it is a plain buyer inquiry that says
 * which LO's flyer it came through. Keep referral asks out of this email.
 */
export default function FlyerInquiryEmail(props: FlyerInquiryEmailProps) {
  const brand = props.brandColor;
  const toLo = props.audience === 'lo';
  const heading = toLo ? `${props.visitorName} wants to talk about a loan` : `New buyer inquiry from ${props.visitorName}`;
  const intro = toLo
    ? `${props.recipientName}, ${props.visitorName} wants to talk about getting a loan for ${props.address}. They wrote from your flyer for this home.`
    : `${props.recipientName}, ${props.visitorName} has a question about your listing at ${props.address}. They wrote from the property flyer ${props.loName} made for this home.`;
  const telHref = props.visitorPhone ? `tel:+1${props.visitorPhone.replace(/\D/g, '')}` : null;
  return (
    <Html>
      <Head />
      <Preview>{`${props.visitorName} about ${props.address}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={{ ...header, backgroundColor: brand }}>
            {props.logoUrl ? (
              <Img src={props.logoUrl} alt={props.loLine} height="36" style={logo} />
            ) : (
              <Text style={{ ...headerName, color: props.brandOn }}>{props.loName}</Text>
            )}
          </Section>
          <Section style={inner}>
            <Text style={eyebrow}>{props.address}</Text>
            <Text style={headingStyle}>{heading}</Text>
            <Text style={copy}>{intro}</Text>
            <Section style={{ ...quote, borderLeftColor: brand }}>
              {props.message.split('\n').map((line, index) => (
                <Text key={index} style={quoteLine}>
                  {line || '\u00a0'}
                </Text>
              ))}
            </Section>
            <Text style={contact}>
              <strong>{props.visitorName}</strong>
              <br />
              <a href={`mailto:${props.visitorEmail}`} style={link}>
                {props.visitorEmail}
              </a>
              {props.visitorPhone && telHref ? (
                <>
                  <br />
                  <a href={telHref} style={link}>
                    {props.visitorPhone}
                  </a>
                </>
              ) : null}
            </Text>
            <Button href={props.pageUrl} style={{ ...button, backgroundColor: brand, color: props.brandOn }}>
              View the flyer
            </Button>
            <Text style={team}>
              {toLo ? 'Your flyer' : 'Flyer by'}
              <br />
              <strong>{props.loName}</strong>
              <br />
              {props.loLine}
              {props.loContact ? (
                <>
                  <br />
                  {props.loContact}
                </>
              ) : null}
            </Text>
            <Text style={fine}>
              Reply to this email to answer {props.visitorName}. Dett sends each message once and does not keep it or add
              anyone to a list. {props.complianceLine}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const main = { backgroundColor: '#f6f7f9', fontFamily: 'Arial, Helvetica, sans-serif', margin: '0', padding: '24px 0' };
const container = {
  backgroundColor: '#ffffff',
  border: '1px solid #e6e8ee',
  borderRadius: '12px',
  margin: '0 auto',
  maxWidth: '520px',
  overflow: 'hidden' as const,
};
const header = { padding: '16px 24px' };
const logo = { display: 'block', backgroundColor: '#ffffff', borderRadius: '4px', padding: '4px' };
const headerName = { fontSize: '16px', fontWeight: 700, margin: '0' };
const inner = { padding: '24px' };
const eyebrow = { color: '#5a616c', fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' as const, margin: '0' };
const headingStyle = { color: '#0b0d12', fontSize: '20px', fontWeight: 700, lineHeight: '1.3', margin: '4px 0 12px' };
const copy = { color: '#232326', fontSize: '15px', lineHeight: '1.5', margin: '0 0 16px' };
const quote = { borderLeft: '4px solid', backgroundColor: '#f6f7f9', borderRadius: '4px', padding: '12px 16px', margin: '0 0 16px' };
const quoteLine = { color: '#0b0d12', fontSize: '15px', lineHeight: '1.5', margin: '0' };
const contact = { color: '#232326', fontSize: '15px', lineHeight: '1.6', margin: '0 0 20px' };
const link = { color: '#0b0d12' };
const button = { borderRadius: '8px', display: 'inline-block', fontSize: '15px', fontWeight: 700, padding: '12px 20px', textDecoration: 'none' };
const team = { color: '#232326', fontSize: '14px', lineHeight: '1.5', margin: '24px 0 0' };
const fine = { color: '#5a616c', fontSize: '12px', lineHeight: '1.5', margin: '16px 0 0' };
