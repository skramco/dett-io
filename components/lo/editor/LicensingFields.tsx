'use client';

import { Autocomplete, Box, Chip, Link, TextField } from '@mui/material';
import { NmlsVerifyBadge } from '@/components/lo/NmlsVerifyBadge';
import { EditorCard, FieldHelp, FieldLabel, FlowButton, Note, editorColors } from '@/components/lo/editor/ui';
import { nmlsCompanyConsumerAccessUrl, nmlsConsumerAccessUrl } from '@/lib/lo/display';
import { licenseStateLabel, type LoEditorForm } from '@/lib/lo/editor';
import { NMLS_RESULT_MESSAGES, type NmlsCheckResult } from '@/lib/lo/nmlsCheck';
import { filterLicenseStates, US_LICENSE_STATES } from '@/lib/lo/states';

export function LicensingFields({
  form,
  verified,
  checkResult,
  checkMessage,
  checkPending,
  onCheck,
  knownSelected,
  extraStates,
  draftReady,
  individualNmls,
  companyNmls,
  onKnownStates,
  onToggleState,
  onSelectAll,
  onClear,
  onFillEmpty,
  onApplyAll,
  onDisclosure,
  onEqualHousing,
  onIndividualNmls,
  onCompanyNmls,
}: {
  form: LoEditorForm;
  verified: boolean;
  /** Latest automated check result for the saved NMLS ID and name, or null before the first check. */
  checkResult: NmlsCheckResult | null;
  /** Message from the last check run in this session. */
  checkMessage: string | null;
  checkPending: boolean;
  /** Saves the draft, then runs the one-time NMLS check. */
  onCheck: () => void;
  knownSelected: { code: string; name: string }[];
  extraStates: string[];
  draftReady: boolean;
  individualNmls: string | null;
  companyNmls: string | null;
  onKnownStates: (selected: readonly { code: string }[]) => void;
  onToggleState: (code: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
  onFillEmpty: () => void;
  onApplyAll: () => void;
  onDisclosure: (code: string, value: string) => void;
  onEqualHousing: (value: 'opportunity' | 'lender') => void;
  onIndividualNmls: (value: string) => void;
  onCompanyNmls: (value: string) => void;
}) {
  return (
    <EditorCard title="Licensing" sub="Shown on your page and checked before you can publish.">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        <Box sx={{ fontWeight: 600, fontSize: 14 }}>Verification</Box>
        <NmlsVerifyBadge verified={verified} />
      </Box>
      <Box sx={{ color: editorColors.muted, fontSize: 13.5, mb: 1.5 }}>
        {verified
          ? 'Your NMLS ID and name matched the NMLS record. You can publish when the checklist is done.'
          : 'We check your individual NMLS ID and name against NMLS records once, when you first save them. Your page stays private until they match. Changing your NMLS ID or name later needs a new check.'}
      </Box>
      {!verified && checkResult && checkResult !== 'verified' ? (
        <Box role="alert">
          <Note tone="warn">{checkMessage ?? NMLS_RESULT_MESSAGES[checkResult]}</Note>
        </Box>
      ) : null}
      {!verified ? (
        <FlowButton kind="secondary" size="sm" type="button" disabled={checkPending} onClick={onCheck} sx={{ mb: 1 }}>
          {checkPending ? 'Checking NMLS…' : checkResult ? 'Retry NMLS check' : 'Check my NMLS ID'}
        </FlowButton>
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
          <FieldHelp>The link opens the public NMLS record in a new tab. Use it to review licenses, then edit the lines yourself. This page does not read that site.</FieldHelp>
        ) : null}
      </Box>
      <Box sx={{ mt: 2 }}>
        <FieldLabel>Licensed states</FieldLabel>
        <Box sx={{ color: editorColors.muted, fontSize: 13.5, mb: 1 }}>
          Choose each state where you are licensed. Search the list or use Select all, then review the licensing line for that state.
          Do not add a state where you work only under temporary authority. Your page calls every state here licensed.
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
          <FlowButton kind="secondary" size="sm" type="button" onClick={onSelectAll}>
            Select all
          </FlowButton>
          <FlowButton kind="secondary" size="sm" type="button" onClick={onClear} disabled={form.licensed_states.length === 0}>
            Clear
          </FlowButton>
        </Box>
        {extraStates.length > 0 ? (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
            {extraStates.map((code) => (
              <Chip key={code} label={`${code} (saved code)`} size="small" onDelete={() => onToggleState(code)} />
            ))}
          </Box>
        ) : null}
      </Box>
      <FieldHelp>
        Draft lines are a starting point from the fields you entered. Confirm each line against your licenses before you publish. Dett.io does not verify or certify the wording.
      </FieldHelp>
      {!draftReady ? <FieldHelp>Fill stays off until your name, company legal name, company NMLS ID, and individual NMLS ID are filled in.</FieldHelp> : null}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
        <FlowButton kind="secondary" size="sm" type="button" disabled={!draftReady || form.licensed_states.length === 0} onClick={onFillEmpty}>
          Fill empty from template
        </FlowButton>
        <FlowButton kind="secondary" size="sm" type="button" disabled={!draftReady || form.licensed_states.length === 0} onClick={onApplyAll}>
          Apply to all selected states
        </FlowButton>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mt: 1.5 }}>
        {form.licensed_states.map((code) => (
          <TextField
            key={code}
            size="small"
            label={`${licenseStateLabel(code)} licensing line`}
            value={form.state_disclosures[code] ?? ''}
            onChange={(event) => onDisclosure(code, event.target.value)}
            fullWidth
          />
        ))}
      </Box>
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
        <FieldHelp>
          {form.equal_housing_variant === 'lender'
            ? 'Choose if your company funds loans (a lender).'
            : 'Choose if your company arranges loans with other lenders (a broker).'}
        </FieldHelp>
      </Box>
    </EditorCard>
  );
}
