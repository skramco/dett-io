import type { StateLicenseInfoMap } from '@/lib/lo/stateFooter';
import { US_LICENSE_STATES } from '@/lib/lo/states';

/**
 * Paste-to-fill for NMLS licenses. The LO (or an admin) copies the "State
 * Licenses/Registrations" table from their NMLS Consumer Access page and
 * pastes it here. Dett.io never fetches that site: NMLS blocks automated
 * requests, so the text only ever comes from a person's own browser.
 *
 * The current NMLS table (checked against a real paste, Dec 2026) is one
 * tab-separated row per license with a "License #" column, where "None"
 * means no number. Older or partial copies are also read: a browser copy can
 * put each table cell on its own line or separate cells with tabs. A row starts with a line
 * that begins with a state name ("Arizona", "California - DFPI", "Texas -
 * SML"). Everything up to the next such line belongs to that row, including
 * the expanded "View Details" text with "Lic/Reg #:" and "Status:".
 */

export const NMLS_PASTE_MAX = 60_000;

export type NmlsPasteKind = 'individual' | 'company';

export interface NmlsPastedLicense {
  code: string;
  /** Regulator text as pasted, for display. */
  regulator: string;
  /** Yes/No from "Authorized to Conduct Business", or null when not in the paste. */
  authorized: boolean | null;
  status: string | null;
  licenseNumber: string | null;
  temporaryAuthority: boolean;
  /** Authorized (or approved) and not in an inactive status. */
  active: boolean;
}

const BY_LENGTH = [...US_LICENSE_STATES].sort((a, b) => b.name.length - a.name.length);

const SECTION_START = /state\s+licenses?\s*\/\s*registrations?/i;
const SECTION_END =
  /^\s*(federal registration|regulatory actions|disciplinary actions|employment history|other trade names|testing|education|branch locations|sponsored mlos|resident\/registered agent|disclosure questions|nmls consumer access)\b/i;

const INACTIVE_STATUS =
  /\b(terminated|revoked|expired|surrendered|denied|withdrawn|inactive|suspended|lapsed|failed to renew|cancel+ed|not authorized)\b/i;
const APPROVED_STATUS = /\b(approved|active|licensed|temporary authority)\b/i;
/** "Lic/Reg #:" or "License Number:". The value must hold a digit, so a following cell such as "Yes" is never read as a number. */
const LICENSE_NUMBER = /(?:lic\s*\/\s*reg\s*#|license\s*(?:\/\s*registration\s*)?(?:number|#))\s*:?\s*((?=[A-Za-z0-9.\-/]*\d)[A-Za-z0-9][A-Za-z0-9.\-/]{0,39})/i;
const STATUS = /\bstatus\s*:\s*([A-Za-z][A-Za-z \-]{1,60}?)(?=\s*(?:\t|\n|status date|renewed|original issue|$|\s{2,}))/i;

function stateAtLineStart(line: string): { code: string; name: string } | null {
  const trimmed = line.trim();
  for (const state of BY_LENGTH) {
    if (trimmed.length < state.name.length) continue;
    if (trimmed.slice(0, state.name.length).toLowerCase() !== state.name.toLowerCase()) continue;
    const next = trimmed.charAt(state.name.length);
    if (next === '' || /[\s\-–(,:\t]/.test(next)) return state;
  }
  return null;
}

/** Only the licenses table when the paste has its heading, else the whole paste. */
function licenseSection(text: string): string[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const start = lines.findIndex((line) => SECTION_START.test(line));
  if (start === -1) return lines;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => SECTION_END.test(line));
  return end === -1 ? rest : rest.slice(0, end);
}

function parseBlock(state: { code: string; name: string }, block: string[]): NmlsPastedLicense {
  const firstLine = block[0].trim();
  const body = block.join('\n');
  const afterName = body.slice(body.toLowerCase().indexOf(state.name.toLowerCase()) + state.name.length);
  const regulator = firstLine.split('\t')[0].trim().slice(0, 120);
  const yesNo = afterName.match(/(?:^|[\s\t])(Yes|No)(?=$|[\s\t])/i);
  const authorized = yesNo ? yesNo[1].toLowerCase() === 'yes' : null;
  const statusMatch = body.match(STATUS);
  const status = statusMatch ? statusMatch[1].trim() : null;
  const numberMatch = body.match(LICENSE_NUMBER);
  const licenseNumber = numberMatch ? numberMatch[1].replace(/[.\-/]+$/, '') : null;
  const temporaryAuthority = /temporary\s+authority/i.test(body);
  const inactive = (status !== null && INACTIVE_STATUS.test(status)) || authorized === false;
  const approved = authorized === true || (status !== null && APPROVED_STATUS.test(status));
  return {
    code: state.code,
    regulator,
    authorized,
    status,
    licenseNumber: licenseNumber || null,
    temporaryAuthority,
    active: approved && !inactive,
  };
}

const EMPTY_CELL = /^(none|n\/a|-|—|–)?$/i;

interface TableColumns {
  number: number;
  status: number;
  authorized: number;
}

/**
 * The current NMLS layout is one tab-separated row per license under a header
 * such as "Regulator, License Name, License #, Status, Auth. to Conduct
 * Business, ...". Returns the column positions when such a header is found.
 */
function tableColumns(lines: readonly string[]): { index: number; columns: TableColumns } | null {
  for (let index = 0; index < lines.length; index += 1) {
    const cells = lines[index].split('\t').map((cell) => cell.trim());
    if (cells.length < 3 || !/^regulator$/i.test(cells[0])) continue;
    const columns: TableColumns = {
      number: cells.findIndex((cell) => /^(license|lic\s*\/\s*reg)\s*(#|number|no\.?)$/i.test(cell)),
      status: cells.findIndex((cell) => /^status$/i.test(cell)),
      authorized: cells.findIndex((cell) => /^auth/i.test(cell)),
    };
    // Without a License # column the numbers sit in expanded detail lines: read it as blocks instead.
    if (columns.number === -1 || (columns.status === -1 && columns.authorized === -1)) continue;
    return { index, columns };
  }
  return null;
}

function parseRow(state: { code: string; name: string }, cells: readonly string[], columns: TableColumns): NmlsPastedLicense {
  const cell = (at: number) => (at >= 0 && at < cells.length ? cells[at].trim() : '');
  const rawNumber = cell(columns.number);
  const licenseNumber =
    !EMPTY_CELL.test(rawNumber) && /\d/.test(rawNumber) && /^[A-Za-z0-9][A-Za-z0-9.\-/]{0,39}$/.test(rawNumber) ? rawNumber : null;
  const status = cell(columns.status) || null;
  const auth = cell(columns.authorized).toLowerCase();
  const authorized = auth === 'yes' ? true : auth === 'no' ? false : null;
  const temporaryAuthority = cells.some((value) => /temporary\s+authority/i.test(value));
  const inactive = (status !== null && INACTIVE_STATUS.test(status)) || authorized === false;
  const approved = authorized === true || (status !== null && APPROVED_STATUS.test(status));
  return {
    code: state.code,
    regulator: cell(0).slice(0, 120),
    authorized,
    status,
    licenseNumber,
    temporaryAuthority,
    active: approved && !inactive,
  };
}

/**
 * One entry per state. When a state has more than one row (for example
 * California DFPI and DRE), an active row wins, and the first license number
 * from an active row is kept.
 */
export function parseNmlsLicensePaste(text: string): NmlsPastedLicense[] {
  const lines = licenseSection(text.slice(0, NMLS_PASTE_MAX));
  const rows: NmlsPastedLicense[] = [];
  const table = tableColumns(lines);
  if (table) {
    for (const line of lines.slice(table.index + 1)) {
      const state = stateAtLineStart(line);
      if (state && line.includes('\t')) rows.push(parseRow(state, line.split('\t'), table.columns));
    }
    return mergeRows(rows);
  }
  let current: { state: { code: string; name: string }; lines: string[] } | null = null;
  for (const line of lines) {
    const state = stateAtLineStart(line);
    if (state) {
      if (current) rows.push(parseBlock(current.state, current.lines));
      current = { state, lines: [line] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) rows.push(parseBlock(current.state, current.lines));
  return mergeRows(rows);
}

function mergeRows(rows: readonly NmlsPastedLicense[]): NmlsPastedLicense[] {
  const merged = new Map<string, NmlsPastedLicense>();
  for (const row of rows) {
    const prior = merged.get(row.code);
    if (!prior) {
      merged.set(row.code, row);
      continue;
    }
    const winner = prior.active || !row.active ? prior : row;
    const other = winner === prior ? row : prior;
    merged.set(row.code, {
      ...winner,
      licenseNumber: winner.licenseNumber ?? (other.active ? other.licenseNumber : null),
      temporaryAuthority: winner.temporaryAuthority && !(other.active && !other.temporaryAuthority),
    });
  }
  const order = new Map(US_LICENSE_STATES.map((state, index) => [state.code, index]));
  return [...merged.values()].sort((a, b) => (order.get(a.code) ?? 0) - (order.get(b.code) ?? 0));
}

export interface NmlsFillForm {
  licensed_states: string[];
  temporary_authority_states: string[];
  state_license_info: StateLicenseInfoMap;
}

export interface NmlsFillSummary {
  kind: NmlsPasteKind;
  /** No state rows were recognized. Nothing changed. */
  empty: boolean;
  /** States now selected because NMLS shows them active (individual paste). */
  states: string[];
  temporary: string[];
  /** Previously selected states that NMLS does not show as active (individual paste). */
  removed: string[];
  /** States in the paste that are not active, with the reason shown. */
  inactive: { code: string; reason: string }[];
  /** States whose license number was filled in. */
  numbers: string[];
}

function inactiveReason(row: NmlsPastedLicense): string {
  if (row.status && INACTIVE_STATUS.test(row.status)) return row.status;
  if (row.authorized === false) return 'not authorized to conduct business';
  return 'no active status found';
}

/**
 * Applies a parsed paste to the editor form.
 *
 * individual: the LO's own record. Selected states become exactly the states
 * NMLS shows as active (temporary authority marked as such), and each license
 * number goes in the LO's own license number field.
 *
 * company: the company record. Selected states do not change. For each
 * selected state the company is active in, its number fills the company
 * license number field.
 */
export function applyNmlsPaste<Form extends NmlsFillForm>(
  form: Form,
  rows: readonly NmlsPastedLicense[],
  kind: NmlsPasteKind,
): { form: Form; summary: NmlsFillSummary } {
  const summary: NmlsFillSummary = { kind, empty: rows.length === 0, states: [], temporary: [], removed: [], inactive: [], numbers: [] };
  if (rows.length === 0) return { form, summary };
  const info: StateLicenseInfoMap = { ...form.state_license_info };
  const active = rows.filter((row) => row.active);
  summary.inactive = rows.filter((row) => !row.active).map((row) => ({ code: row.code, reason: inactiveReason(row) }));

  if (kind === 'company') {
    for (const row of active) {
      if (!form.licensed_states.includes(row.code) || !row.licenseNumber) continue;
      info[row.code] = { ...(info[row.code] ?? {}), license_number: row.licenseNumber };
      summary.numbers.push(row.code);
    }
    return { form: { ...form, state_license_info: info }, summary };
  }

  const states = active.map((row) => row.code);
  const temporary = active.filter((row) => row.temporaryAuthority).map((row) => row.code);
  for (const row of active) {
    if (!row.licenseNumber) continue;
    info[row.code] = { ...(info[row.code] ?? {}), individual_license_number: row.licenseNumber };
    summary.numbers.push(row.code);
  }
  summary.states = states;
  summary.temporary = temporary;
  summary.removed = form.licensed_states.filter((code) => !states.includes(code));
  return {
    form: { ...form, licensed_states: states, temporary_authority_states: temporary, state_license_info: info },
    summary,
  };
}

/** For /admin: how the LO's selected states compare with a pasted NMLS record. */
export function compareNmlsStates(
  selected: readonly string[],
  temporarySelected: readonly string[],
  rows: readonly NmlsPastedLicense[],
): { missingOnNmls: string[]; notSelected: string[]; temporaryMismatch: string[] } {
  const active = rows.filter((row) => row.active);
  const activeCodes = new Set(active.map((row) => row.code));
  const temporaryCodes = new Set(active.filter((row) => row.temporaryAuthority).map((row) => row.code));
  return {
    missingOnNmls: selected.filter((code) => !activeCodes.has(code)),
    notSelected: [...activeCodes].filter((code) => !selected.includes(code)),
    temporaryMismatch: selected.filter((code) => activeCodes.has(code) && temporaryCodes.has(code) !== temporarySelected.includes(code)),
  };
}
