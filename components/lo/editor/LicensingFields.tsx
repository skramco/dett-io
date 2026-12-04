'use client';

import { Autocomplete, Box, Checkbox, Chip, FormControlLabel, Link, MenuItem, TextField } from '@mui/material';
import { NmlsVerifyBadge } from '@/components/lo/NmlsVerifyBadge';
import { EditorCard, FieldHelp, FieldLabel, FlowButton, Note, editorColors } from '@/components/lo/editor/ui';
import { nmlsCompanyConsumerAccessUrl, nmlsConsumerAccessUrl } from '@/lib/lo/display';
import { editorStateLine, licenseStateLabel, type LoEditorForm } from '@/lib/lo/editor';
import { equalHousingLabel, equalHousingLogoSrc } from '@/lib/lo/compliance';
import { missingStateFields, stateFieldRequirements, type StateLicenseInfo } from '@/lib/lo/stateFooter';
import { NMLS_RESULT_MESSAGES, NMLS_SUPPORT_EMAIL, type NmlsCheckResult } from '@/lib/lo/nmlsCheck';
import { filterLicenseStates, US_LICENSE_STATES } from '@/lib/lo/states';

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
  verifiedStates,
  newYorkApproved,
  newYorkConfirmed,
  onNewYorkConfirm,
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
  /** States Dett.io checked on NMLS Consumer Access. */
  verifiedStates: readonly string[];
  /** An admin accepted the New York DFS website confirmation. */
  newYorkApproved: boolean;
  /** The LO's New York DFS confirmation checkbox. */
  newYorkConfirmed: boolean;
  onNewYorkConfirm: (value: boolean) => void;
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
          getOptionDisabled={(option) => option.code === 'NY' && !newYorkApproved && !form.licensed_states.includes('NY')}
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
          Pick only states where NMLS shows your license as active. Dett.io checks each state on your NMLS record before your page can publish.
        </FieldHelp>
        {!newYorkApproved ? (
          <Box data-new-york-block="" sx={{ mt: 1.25, border: '1px solid #E3E6EC', borderRadius: '8px', p: 1.25, bgcolor: '#FAFBFD' }}>
            <Box sx={{ fontSize: 13.5, fontWeight: 600 }}>Not available yet: New York requires DFS approval of this website.</Box>
            <FormControlLabel
              sx={{ m: 0, mt: 0.5, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { fontSize: 13.5 } }}
              control={<Checkbox size="small" checked={newYorkConfirmed} onChange={(event) => onNewYorkConfirm(event.target.checked)} sx={{ pt: 0.25 }} />}
              label="My company's New York DFS website authorization covers this dett.io page."
            />
            <FieldHelp>
              {newYorkConfirmed
                ? 'Saved with your draft. Dett.io reviews it, then you can add New York.'
                : 'Check this only if your company told you its DFS website authorization covers this page.'}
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
            nmlsChecked={verifiedStates.includes(code)}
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
  nmlsChecked,
  onToggleTemporaryAuthority,
  onStateLicense,
}: {
  form: LoEditorForm;
  code: string;
  nmlsChecked: boolean;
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
          <Box component="span" data-state-nmls={nmlsChecked ? 'checked' : 'waiting'} sx={{ fontSize: 12.5, color: nmlsChecked ? editorColors.ok : editorColors.muted }}>
            {nmlsChecked ? 'Checked on NMLS' : 'Waiting for Dett.io to check NMLS'}
          </Box>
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
