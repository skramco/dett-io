import { Body, Button, Container, Head, Html, Img, Preview, Section, Text } from '@react-email/components';

export interface FlyerNumbersEmailRow {
  label: string;
  value: string;
}

export interface FlyerNumbersEmailProps {
  address: string;
  priceLine: string;
  monthlyLine: string;
  rows: FlyerNumbersEmailRow[];
  assumptions: string;
  reopenUrl: string;
  brandColor: string;
  brandOn: string;
  logoUrl: string | null;
  loName: string;
  loLine: string;
  loContact: string;
  agentName: string | null;
  agentLine: string | null;
  complianceLine: string;
}

/** The buyer's own numbers for one flyer, in the loan officer's brand color. */
export default function FlyerNumbersEmail(props: FlyerNumbersEmailProps) {
  const brand = props.brandColor;
  return (
    <Html>
      <Head />
      <Preview>{`Your numbers for ${props.address}: ${props.monthlyLine}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={{ ...header, backgroundColor: brand }}>
            {props.logoUrl ? (
              <Img src={props.logoUrl} alt={props.loLine} height="36" style={logo} />
            ) : (
              <Text style={{ ...headerName, color: props.brandOn }}>{props.loLine}</Text>
            )}
          </Section>
          <Section style={inner}>
            <Text style={eyebrow}>Your numbers for</Text>
            <Text style={heading}>{props.address}</Text>
            <Text style={copy}>{props.priceLine}</Text>
            <Text style={{ ...monthly, color: brand }}>{props.monthlyLine}</Text>
            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={table}>
              <tbody>
                {props.rows.map((row) => (
                  <tr key={row.label}>
                    <td style={cellLabel}>{row.label}</td>
                    <td style={cellValue}>{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Button href={props.reopenUrl} style={{ ...button, backgroundColor: brand, color: props.brandOn }}>
              Reopen my numbers
            </Button>
            <Text style={fine}>{props.assumptions}</Text>
            <Text style={team}>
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
            {props.agentName ? (
              <Text style={team}>
                <strong>{props.agentName}</strong>
                {props.agentLine ? (
                  <>
                    <br />
                    {props.agentLine}
                  </>
                ) : null}
              </Text>
            ) : null}
            <Text style={fine}>
              You asked for this email on the flyer page. It is sent once and your address is not added to a list. Estimates
              are for illustration only, not a loan offer, pre-approval or commitment to lend. {props.complianceLine}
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
const heading = { color: '#0b0d12', fontSize: '20px', fontWeight: 700, lineHeight: '1.3', margin: '4px 0 4px' };
const copy = { color: '#232326', fontSize: '15px', lineHeight: '1.5', margin: '0 0 12px' };
const monthly = { fontSize: '30px', fontWeight: 800, margin: '0 0 12px' };
const table = { borderCollapse: 'collapse' as const, margin: '0 0 20px' };
const cellLabel = { borderTop: '1px solid #e6e8ee', color: '#3b414b', fontSize: '14px', padding: '8px 0' };
const cellValue = { ...cellLabel, color: '#0b0d12', fontWeight: 700, textAlign: 'right' as const };
const button = { borderRadius: '8px', display: 'inline-block', fontSize: '15px', fontWeight: 700, padding: '12px 20px', textDecoration: 'none' };
const team = { color: '#232326', fontSize: '14px', lineHeight: '1.5', margin: '20px 0 0' };
const fine = { color: '#5a616c', fontSize: '12px', lineHeight: '1.5', margin: '16px 0 0' };
