'use client';

import { useState } from 'react';
import { Autocomplete, Box, Checkbox, Chip, FormControlLabel, Link, MenuItem, Radio, RadioGroup, TextField } from '@mui/material';
import { NmlsVerifyBadge } from '@/components/lo/NmlsVerifyBadge';
import { EditorCard, FieldHelp, FieldLabel, FlowButton, Note, editorColors } from '@/components/lo/editor/ui';
import { nmlsCompanyConsumerAccessUrl, nmlsConsumerAccessUrl } from '@/lib/lo/display';
import { editorStateLine, licenseStateLabel, type LoEditorForm } from '@/lib/lo/editor';
import { equalHousingLabel, equalHousingLogoSrc } from '@/lib/lo/compliance';
import { missingStateFields, stateFieldRequirements, type StateLicenseInfo } from '@/lib/lo/stateFooter';
import { NMLS_RESULT_MESSAGES, NMLS_SUPPORT_EMAIL, type NmlsCheckResult } from '@/lib/lo/nmlsCheck';
import { filterLicenseStates, US_LICENSE_STATES } from '@/lib/lo/states';
import { NMLS_PASTE_MAX, type NmlsFillSummary, type NmlsPasteKind } from '@/lib/lo/nmlsPaste';

export function LicensingFields({
  form,
  verified,
  checkResult,
  knownSelected,
  extraStates,
  individualNmls,
  companyNmls,
  onKnownStates,
  onToggleState,
  onToggleTemporaryAuthority,
  onClear,
  onStateLicense,
  onEqualHousing,
  onIndividualNmls,
  onCompanyNmls,
  newYorkConfirmed,
  onNewYorkConfirm,
  onNmlsPaste,
}: {
  form: LoEditorForm;
  verified: boolean;
  /** Latest Dett.io decision on the saved NMLS ID and name, or null while pending authorization. */
  checkResult: NmlsCheckResult | null;
  knownSelected: { code: string; name: string }[];
  extraStates: string[];
  individualNmls: string | null;
  companyNmls: string | null;
  onKnownStates: (selected: readonly { code: string }[]) => void;
  onToggleState: (code: string) => void;
  onToggleTemporaryAuthority: (code: string) => void;
  onClear: () => void;
  onStateLicense: (code: string, key: keyof StateLicenseInfo, value: string) => void;
  onEqualHousing: (value: 'opportunity' | 'lender') => void;
  onIndividualNmls: (value: string) => void;
  onCompanyNmls: (value: string) => void;
  /** The LO's New York DFS confirmation checkbox. */
  newYorkConfirmed: boolean;
  onNewYorkConfirm: (value: boolean) => void;
  /** Fills states and license numbers from text the LO copied from NMLS Consumer Access. */
  onNmlsPaste: (kind: NmlsPasteKind, text: string) => NmlsFillSummary;
}) {
  return (
    <EditorCard title="Licensing" sub="Shown on your page and checked before you can publish.">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        <Box sx={{ fontWeight: 600, fontSize: 14 }}>Verification</Box>
        <NmlsVerifyBadge verified={verified} />
      </Box>
      <Box sx={{ color: editorColors.muted, fontSize: 13.5, mb: 1.5 }}>
        {verified
          ? 'Dett.io approved your NMLS ID and name. You can publish when the checklist is done.'
          : `Pending authorization. Dett.io reviews your individual NMLS ID and name against the NMLS record by hand. Your page stays private until it is approved. Changing your NMLS ID or name later needs a new approval. Questions: ${NMLS_SUPPORT_EMAIL}.`}
      </Box>
      {!verified && checkResult && checkResult !== 'verified' ? (
        <Box role="alert">
          <Note tone="warn">{NMLS_RESULT_MESSAGES[checkResult]}</Note>
        </Box>
      ) : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 2 }}>
        <Box>
          <FieldLabel htmlFor="lo-individual-nmls">Individual NMLS ID</FieldLabel>
          <TextField
            id="lo-individual-nmls"
            value={form.individual_nmls_id}
            onChange={(event) => onIndividualNmls(event.target.value)}
            helperText="Digits only."
            fullWidth
            size="small"
            slotProps={{ htmlInput: { 'aria-label': 'Individual NMLS ID' } }}
          />
        </Box>
        <Box>
          <FieldLabel htmlFor="lo-company-nmls">Company NMLS ID</FieldLabel>
          <TextField
            id="lo-company-nmls"
            value={form.company_nmls_id}
            onChange={(event) => onCompanyNmls(event.target.value)}
            helperText="Digits only."
            fullWidth
            size="small"
          />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 1 }}>
        {individualNmls ? (
          <Link href={nmlsConsumerAccessUrl(individualNmls)} target="_blank" rel="noopener noreferrer">
            Look up on NMLS Consumer Access
          </Link>
        ) : null}
        {companyNmls ? (
          <Link href={nmlsCompanyConsumerAccessUrl(companyNmls)} target="_blank" rel="noopener noreferrer">
            Look up the company on NMLS Consumer Access
          </Link>
        ) : null}
        {individualNmls || companyNmls ? (
          <FieldHelp>The link opens the public NMLS record in a new tab. Use it to check your licenses and license numbers. This page does not read that site.</FieldHelp>
        ) : null}
      </Box>
      <NmlsPasteFill onNmlsPaste={onNmlsPaste} />
      <Box sx={{ mt: 2 }}>
        <FieldLabel>Licensed states</FieldLabel>
        <Box sx={{ color: editorColors.muted, fontSize: 13.5, mb: 1 }}>
          Choose each state where you can originate. We write the footer each state requires from your details. Some states need more, such as a state license number, and the page cannot publish until you add it.
          Mark a state as temporary authority if you work there under temporary authority. Your page lists those states apart and never calls them licensed.
        </Box>
        <Autocomplete
          multiple
          disableCloseOnSelect
          disableClearable
          options={US_LICENSE_STATES}
          value={knownSelected}
          onChange={(_event, value) => onKnownStates(value)}
          getOptionLabel={(option) => option.name}
          isOptionEqualToValue={(option, value) => option.code === value.code}
          filterOptions={(options, state) => {
            const allowed = new Set(filterLicenseStates(state.inputValue).map((item) => item.code));
            return options.filter((option) => allowed.has(option.code));
          }}
          noOptionsText="No matching state"
          renderInput={(params) => <TextField {...params} label="Licensed states" placeholder="Search states" fullWidth />}
        />
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
          <FlowButton kind="secondary" size="sm" type="button" onClick={onClear} disabled={form.licensed_states.length === 0}>
            Clear
          </FlowButton>
        </Box>
        <FieldHelp>
          Pick only states where NMLS shows your license as active, and enter any license number a state asks for. You confirm these are correct and kept current when you publish.
        </FieldHelp>
        {form.licensed_states.includes('NY') ? (
          <Box data-new-york-block="" sx={{ mt: 1.25, border: '1px solid #E3E6EC', borderRadius: '8px', p: 1.25, bgcolor: '#FAFBFD' }}>
            <Box sx={{ fontSize: 13.5, fontWeight: 600 }}>New York: your company must have DFS authorization to advertise on this website.</Box>
            <FormControlLabel
              sx={{ m: 0, mt: 0.5, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { fontSize: 13.5 } }}
              control={<Checkbox size="small" checked={newYorkConfirmed} onChange={(event) => onNewYorkConfirm(event.target.checked)} sx={{ pt: 0.25 }} />}
              label="My company's New York DFS website authorization covers this dett.io page."
            />
            <FieldHelp>
              {newYorkConfirmed
                ? 'Saved with your draft. Your page can publish with New York.'
                : 'Your page cannot publish with New York until this is checked. Check it only if your company confirmed its DFS website authorization covers this page.'}
            </FieldHelp>
          </Box>
        ) : null}
        {extraStates.length > 0 ? (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
            {extraStates.map((code) => (
              <Chip key={code} label={`${code} (saved code)`} size="small" onDelete={() => onToggleState(code)} />
            ))}
          </Box>
        ) : null}
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1.5 }}>
        {form.licensed_states.map((code) => (
          <StateFooterCard
            key={code}
            form={form}
            code={code}
            onToggleTemporaryAuthority={onToggleTemporaryAuthority}
            onStateLicense={onStateLicense}
          />
        ))}
      </Box>
      {form.licensed_states.length > 0 ? (
        <FieldHelp>
          Footer wording follows each state&apos;s advertising rules as we read them. It is not legal advice. Check it with your compliance team before you publish.
        </FieldHelp>
      ) : null}
      <Box sx={{ mt: 2.5 }}>
        <FieldLabel>Equal housing statement</FieldLabel>
        <Box role="radiogroup" aria-label="Equal housing statement" sx={{ display: 'inline-flex', bgcolor: '#EEF0F4', borderRadius: '6px', p: '4px', gap: '4px', maxWidth: '100%', flexWrap: 'wrap' }}>
          <FlowButton kind="text" size="sm" type="button" role="radio" aria-checked={form.equal_housing_variant === 'lender'} onClick={() => onEqualHousing('lender')} sx={{ borderRadius: '4px', bgcolor: form.equal_housing_variant === 'lender' ? '#fff' : 'transparent', color: form.equal_housing_variant === 'lender' ? editorColors.blue : editorColors.muted }}>
            Equal Housing Lender
          </FlowButton>
          <FlowButton kind="text" size="sm" type="button" role="radio" aria-checked={form.equal_housing_variant === 'opportunity'} onClick={() => onEqualHousing('opportunity')} sx={{ borderRadius: '4px', bgcolor: form.equal_housing_variant === 'opportunity' ? '#fff' : 'transparent', color: form.equal_housing_variant === 'opportunity' ? editorColors.blue : editorColors.muted }}>
            Equal Housing Opportunity
          </FlowButton>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 1.25 }}>
          <Box
            component="img"
            src={equalHousingLogoSrc(form.equal_housing_variant)}
            alt={equalHousingLabel(form.equal_housing_variant)}
            sx={{ width: 48, height: 'auto', display: 'block' }}
          />
          <FieldHelp>
            Either logo is acceptable for most mortgage companies. Banks supervised by the FDIC and credit unions must use one of these two. Use the one your company uses.
          </FieldHelp>
        </Box>
      </Box>
    </EditorCard>
  );
}

function StateFooterCard({
  form,
  code,
  onToggleTemporaryAuthority,
  onStateLicense,
}: {
  form: LoEditorForm;
  code: string;
  onToggleTemporaryAuthority: (code: string) => void;
  onStateLicense: (code: string, key: keyof StateLicenseInfo, value: string) => void;
}) {
  const name = licenseStateLabel(code);
  const temporary = form.temporary_authority_states.includes(code);
  const info = form.state_license_info[code];
  const fields = stateFieldRequirements(code, info);
  const missing = missingStateFields(form, code);
  const line = editorStateLine(form, code);
  return (
    <Box
      data-state-card={code}
      sx={{ border: '1px solid', borderColor: missing.length ? '#E8B4A6' : '#E3E6EC', borderRadius: '8px', p: 1.5, bgcolor: '#fff' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
          <Box sx={{ fontWeight: 700, fontSize: 14 }}>{name}</Box>
        </Box>
        <FormControlLabel
          sx={{ m: 0, '& .MuiFormControlLabel-label': { fontSize: 13 } }}
          control={<Checkbox size="small" checked={temporary} onChange={() => onToggleTemporaryAuthority(code)} />}
          label="Temporary authority (not licensed yet)"
        />
      </Box>
      {fields.length > 0 ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5, mt: 1 }}>
          {fields.map((field) => {
            const key = field.kind as keyof StateLicenseInfo;
            const value = info?.[key] ?? '';
            if (field.options) {
              return (
                <TextField
                  key={field.kind}
                  select
                  size="small"
                  label={field.label}
                  value={value}
                  required={field.required}
                  onChange={(event) => onStateLicense(code, key, event.target.value)}
                  fullWidth
                >
                  {field.options.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              );
            }
            return (
              <TextField
                key={field.kind}
                size="small"
                label={field.label}
                value={value}
                required={field.required}
                error={field.required && !String(value).trim()}
                helperText={field.help}
                onChange={(event) => onStateLicense(code, key, event.target.value)}
                fullWidth
              />
            );
          })}
        </Box>
      ) : null}
      {line ? (
        <Box sx={{ mt: 1, fontSize: 12.5, color: editorColors.muted }} data-state-preview={code}>
          {line}
        </Box>
      ) : (
        <Box role="alert" sx={{ mt: 1 }}>
          <Note tone="warn">Needed for the {name} footer: {missing.join(', ')}.</Note>
        </Box>
      )}
    </Box>
  );
}

function stateList(codes: readonly string[]): string {
  return codes.map((code) => licenseStateLabel(code)).join(', ');
}

/** "Fill in from NMLS": the LO pastes the licenses table copied from NMLS Consumer Access. */
function NmlsPasteFill({ onNmlsPaste }: { onNmlsPaste: (kind: NmlsPasteKind, text: string) => NmlsFillSummary }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<NmlsPasteKind>('individual');
  const [text, setText] = useState('');
  const [summary, setSummary] = useState<NmlsFillSummary | null>(null);
  if (!open) {
    return (
      <Box sx={{ mt: 1.5 }}>
        <FlowButton kind="secondary" size="sm" type="button" onClick={() => setOpen(true)}>
          Fill in from NMLS
        </FlowButton>
        <FieldHelp>Copy the State Licenses table from your NMLS Consumer Access page and paste it here. We fill in your states and license numbers.</FieldHelp>
      </Box>
    );
  }
  return (
    <Box data-nmls-paste="" sx={{ mt: 1.5, border: '1px solid #E3E6EC', borderRadius: '8px', p: 1.5, bgcolor: '#FAFBFD' }}>
      <Box sx={{ fontWeight: 600, fontSize: 14 }}>Fill in from NMLS</Box>
      <Box sx={{ color: editorColors.muted, fontSize: 13.5, mt: 0.5 }}>
        Open your NMLS Consumer Access page with the link above. Under State Licenses/Registrations, select the whole table from the Regulator heading to the last state, copy it, and paste it below.
      </Box>
      <RadioGroup row value={kind} onChange={(event) => setKind(event.target.value as NmlsPasteKind)} sx={{ mt: 1 }} aria-label="Whose NMLS record">
        <FormControlLabel value="individual" control={<Radio size="small" />} label="My record (sets my states)" sx={{ '& .MuiFormControlLabel-label': { fontSize: 13.5 } }} />
        <FormControlLabel value="company" control={<Radio size="small" />} label="My company's record (company license numbers)" sx={{ '& .MuiFormControlLabel-label': { fontSize: 13.5 } }} />
      </RadioGroup>
      <TextField
        value={text}
        onChange={(event) => setText(event.target.value.slice(0, NMLS_PASTE_MAX))}
        multiline
        minRows={4}
        maxRows={12}
        fullWidth
        size="small"
        placeholder="Paste the NMLS licenses table here"
        slotProps={{ htmlInput: { 'aria-label': 'Pasted NMLS licenses' } }}
        sx={{ mt: 1, bgcolor: '#fff' }}
      />
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
        <FlowButton
          kind="primary"
          size="sm"
          type="button"
          disabled={!text.trim()}
          onClick={() => {
            setSummary(onNmlsPaste(kind, text));
          }}
        >
          Fill in
        </FlowButton>
        <FlowButton kind="text" size="sm" type="button" onClick={() => { setOpen(false); setSummary(null); setText(''); }}>
          Close
        </FlowButton>
      </Box>
      {summary ? <NmlsFillResult summary={summary} /> : null}
    </Box>
  );
}

function NmlsFillResult({ summary }: { summary: NmlsFillSummary }) {
  if (summary.empty) {
    return (
      <Box role="alert" sx={{ mt: 1 }}>
        <Note tone="warn">We did not find any state licenses in that text. Copy the State Licenses/Registrations table from NMLS Consumer Access and try again. Nothing changed.</Note>
      </Box>
    );
  }
  const lines: string[] = [];
  if (summary.kind === 'individual') {
    lines.push(summary.states.length ? `Licensed states set from NMLS: ${stateList(summary.states)}.` : 'NMLS shows no active licenses, so no states are selected.');
    if (summary.temporary.length) lines.push(`Marked as temporary authority: ${stateList(summary.temporary)}.`);
    if (summary.removed.length) lines.push(`Removed because NMLS does not show them as active: ${stateList(summary.removed)}.`);
  }
  if (summary.numbers.length) {
    lines.push(`${summary.kind === 'company' ? 'Company license numbers' : 'Your license numbers'} filled in for: ${stateList(summary.numbers)}.`);
  } else if (summary.kind === 'company') {
    lines.push('No company license numbers matched your selected states. Include the License # column when you copy.');
  }
  if (summary.inactive.length) {
    lines.push(`Not active on NMLS: ${summary.inactive.map((item) => `${licenseStateLabel(item.code)} (${item.reason})`).join(', ')}.`);
  }
  return (
    <Box role="status" sx={{ mt: 1 }}>
      <Note tone="info">
        {lines.map((line) => (
          <Box key={line} component="span" sx={{ display: 'block' }}>
            {line}
          </Box>
        ))}
        <Box component="span" sx={{ display: 'block', mt: 0.5 }}>Check each state below, then save. Some states still need a license type you choose.</Box>
      </Note>
    </Box>
  );
}
