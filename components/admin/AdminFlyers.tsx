'use client';

import { Box } from '@mui/material';
import { useRouter } from 'next/navigation';
import { Fragment, useMemo, useState, useSyncExternalStore } from 'react';
import { FlowButton, editorColors, editorInputSx } from '@/components/lo/editor/ui';
import {
  groupFlyersByOfficer,
  type AdminFlyerList,
  type AdminFlyerOfficer,
  type AdminFlyerProperty,
  type AdminFlyerRealtor,
  type AdminFlyerRow,
} from '@/lib/admin/flyers';

type Filter = 'active' | 'expired' | 'shared' | 'all';
type GroupBy = 'home' | 'officer';

const cellSx = { p: '8px 10px', borderBottom: `1px solid ${editorColors.line}`, fontSize: 13, verticalAlign: 'top' } as const;

function utc(iso: string): string {
  return `${iso.replace('T', ' ').slice(0, 16)} UTC`;
}

const noSubscribe = () => () => {};

/** A date and time in the viewer's own time zone once the page is open; UTC on the server. */
function LocalTime({ iso }: { iso: string }) {
  const onClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  const date = new Date(iso);
  if (!onClient || Number.isNaN(date.getTime())) return <>{utc(iso)}</>;
  return <>{date.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</>;
}

/** "in 3d 4h", "in 5h", "2d ago". */
export function relativeTo(iso: string, now: Date): string {
  const diff = new Date(iso).getTime() - now.getTime();
  const abs = Math.abs(diff);
  const days = Math.floor(abs / 86400000);
  const hours = Math.floor((abs % 86400000) / 3600000);
  const minutes = Math.floor((abs % 3600000) / 60000);
  const span = days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h` : `${Math.max(1, minutes)}m`;
  return diff >= 0 ? `in ${span}` : `${span} ago`;
}

function money(value: number | null): string | null {
  return value === null ? null : `$${Math.round(value).toLocaleString('en-US')}`;
}

function RealtorCell({ realtor }: { realtor: AdminFlyerRealtor | null }) {
  if (!realtor) return <Box sx={{ color: editorColors.muted }}>No Realtor</Box>;
  return (
    <>
      <Box sx={{ fontWeight: 600 }}>{realtor.name}</Box>
      {realtor.brokerage ? <Box sx={{ color: editorColors.muted }}>{realtor.brokerage}</Box> : null}
      {realtor.phone ? <Box sx={{ color: editorColors.muted }}>{realtor.phone}</Box> : null}
      {realtor.email ? <Box sx={{ color: editorColors.muted }}>{realtor.email}</Box> : null}
    </>
  );
}

function matches(group: AdminFlyerProperty, needle: string): boolean {
  if (!needle) return true;
  const values = [
    group.address,
    group.mlsNumber,
    ...group.realtors.flatMap((realtor) => [realtor.name, realtor.brokerage, realtor.email]),
    ...group.flyers.flatMap((row) => [row.loName, row.loSlug]),
  ];
  return values.some((value) => value && value.toLowerCase().includes(needle));
}

function officerMatches(officer: AdminFlyerOfficer, needle: string): boolean {
  if (!needle) return true;
  const values = [
    officer.name,
    officer.slug,
    ...officer.flyers.flatMap((row) => [row.address, row.mlsNumber, row.realtor?.name, row.realtor?.brokerage, row.realtor?.email]),
  ];
  return values.some((value) => value && value.toLowerCase().includes(needle));
}

function keepRow(row: AdminFlyerRow, filter: Filter): boolean {
  if (filter === 'active') return row.active;
  if (filter === 'expired') return !row.active;
  return true;
}

const HEADERS = ['Realtor', 'Status', 'Published', 'Expires', 'Views', 'QR scans', 'Last 7 days', 'Last view', 'Flyer'];

const smallInputSx = { ...editorInputSx, height: 30, fontSize: 13, px: 1 } as const;

/** +15 days, +30 days, or any number of days or an end date. Saves at once and refreshes the list. */
function ExpiryControl({ pageId }: { pageId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState('');
  const [until, setUntil] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function save(change: { add_days: number } | { until: string }) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/flyers/expiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page_id: pageId, ...change }),
      });
      const json = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && json.ok) {
        setOpen(false);
        setDays('');
        setUntil('');
        router.refresh();
      } else {
        setError(json.error ?? 'That change did not save.');
      }
    } catch {
      setError('That change did not save.');
    }
    setBusy(false);
  }

  return (
    <Box sx={{ mt: 0.75 }}>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <FlowButton kind="secondary" size="sm" disabled={busy} onClick={() => save({ add_days: 15 })}>
          +15 days
        </FlowButton>
        <FlowButton kind="secondary" size="sm" disabled={busy} onClick={() => save({ add_days: 30 })}>
          +30 days
        </FlowButton>
        <FlowButton kind="secondary" size="sm" disabled={busy} onClick={() => setOpen((value) => !value)}>
          Other
        </FlowButton>
      </Box>
      {open ? (
        <Box sx={{ display: 'grid', gap: 0.5, mt: 0.75 }}>
          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
            <Box
              component="input"
              type="number"
              min={1}
              max={365}
              aria-label="Days to add"
              placeholder="Days"
              value={days}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => setDays(event.target.value)}
              sx={{ ...smallInputSx, width: 80 }}
            />
            <FlowButton
              kind="primary"
              size="sm"
              disabled={busy || !/^\d+$/.test(days)}
              onClick={() => save({ add_days: Number(days) })}
            >
              Add days
            </FlowButton>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
            <Box
              component="input"
              type="date"
              aria-label="New end date"
              value={until}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => setUntil(event.target.value)}
              sx={{ ...smallInputSx, width: 140 }}
            />
            <FlowButton
              kind="primary"
              size="sm"
              disabled={busy || !until}
              // The end of the chosen day, in the admin's time zone.
              onClick={() => save({ until: new Date(`${until}T23:59:00`).toISOString() })}
            >
              Set end date
            </FlowButton>
          </Box>
        </Box>
      ) : null}
      {error ? <Box sx={{ color: editorColors.bad, mt: 0.5, whiteSpace: 'normal', maxWidth: 260 }}>{error}</Box> : null}
    </Box>
  );
}

/** Every column after the first, shared by both groupings. */
function FlyerCells({ row, now }: { row: AdminFlyerRow; now: Date }) {
  return (
    <>
      <Box component="td" sx={{ ...cellSx, minWidth: 160 }}>
        <RealtorCell realtor={row.realtor} />
      </Box>
      <Box component="td" sx={{ ...cellSx, whiteSpace: 'nowrap' }}>
        <Box sx={{ color: row.active ? editorColors.ok : editorColors.muted, fontWeight: 600 }}>{row.active ? 'Live' : 'Expired'}</Box>
        {row.active && !row.loLive ? <Box sx={{ color: editorColors.warn }}>LO page not live</Box> : null}
      </Box>
      <Box component="td" sx={{ ...cellSx, whiteSpace: 'nowrap' }}>
        <LocalTime iso={row.publishedAt} />
      </Box>
      <Box component="td" sx={{ ...cellSx, whiteSpace: 'nowrap' }}>
        <LocalTime iso={row.expiresAt} />
        <Box sx={{ color: editorColors.muted }}>{relativeTo(row.expiresAt, now)}</Box>
        <ExpiryControl pageId={row.id} />
      </Box>
      <Box component="td" sx={cellSx}>{row.views}</Box>
      <Box component="td" sx={cellSx}>{row.qrScans}</Box>
      <Box component="td" sx={cellSx}>{row.views7}</Box>
      <Box component="td" sx={{ ...cellSx, whiteSpace: 'nowrap' }}>{row.lastViewAt ? relativeTo(row.lastViewAt, now) : '-'}</Box>
      <Box component="td" sx={{ ...cellSx, whiteSpace: 'nowrap' }}>
        {row.path ? (
          <>
            <Box component="a" href={row.path} target="_blank" rel="noopener" sx={{ color: editorColors.blue }}>
              Open
            </Box>
            {' · '}
            <Box component="a" href={`${row.path}/print`} target="_blank" rel="noopener" sx={{ color: editorColors.blue }}>
              Print
            </Box>
          </>
        ) : (
          '-'
        )}
      </Box>
    </>
  );
}

function GroupHeader({ photo, title, sub, link }: { photo: string | null; title: string; sub: string; link?: string | null }) {
  return (
    <tr>
      <Box component="td" colSpan={10} sx={{ ...cellSx, bgcolor: editorColors.blueTint, borderTop: `2px solid ${editorColors.line}` }}>
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          {photo ? (
            <Box component="img" src={photo} alt="" sx={{ width: 64, height: 44, objectFit: 'cover', borderRadius: '4px', flex: '0 0 auto' }} />
          ) : null}
          <Box>
            <Box sx={{ fontWeight: 700, fontSize: 14 }}>
              {title}
              {link ? (
                <Box component="a" href={`/lo/${link}`} target="_blank" rel="noopener" sx={{ color: editorColors.blue, fontWeight: 400, ml: 1 }}>
                  /lo/{link}
                </Box>
              ) : null}
            </Box>
            <Box sx={{ color: editorColors.muted }}>{sub}</Box>
          </Box>
        </Box>
      </Box>
    </tr>
  );
}

function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

export function AdminFlyers({ list, nowIso }: { list: AdminFlyerList; nowIso: string }) {
  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const [groupBy, setGroupBy] = useState<GroupBy>('home');
  const [filter, setFilter] = useState<Filter>('active');
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();

  const homes = useMemo(
    () =>
      list.properties
        .map((group) => ({ ...group, flyers: group.flyers.filter((row) => keepRow(row, filter)) }))
        .filter((group) => group.flyers.length > 0)
        .filter((group) => filter !== 'shared' || new Set(group.flyers.map((row) => row.profileId)).size > 1)
        .filter((group) => matches(group, needle)),
    [list.properties, filter, needle],
  );

  const officers = useMemo(
    () =>
      groupFlyersByOfficer(list.properties)
        .map((officer) => ({
          ...officer,
          flyers: officer.flyers.filter((row) => keepRow(row, filter) && (filter !== 'shared' || row.officersOnHome > 1)),
        }))
        .filter((officer) => officer.flyers.length > 0)
        .filter((officer) => officerMatches(officer, needle)),
    [list.properties, filter, needle],
  );

  const { totals } = list;
  const empty = groupBy === 'home' ? homes.length === 0 : officers.length === 0;

  return (
    <>
      <Box sx={{ color: editorColors.muted, fontSize: 13, mb: 1 }}>
        {totals.flyers} flyers ({totals.active} live) on {totals.properties} homes. {totals.sharedProperties}{' '}
        {totals.sharedProperties === 1 ? 'home is' : 'homes are'} promoted by more than one loan officer; each officer&apos;s flyer expires on
        its own clock. Views are every flyer view since it was published. Adding days to an expired flyer counts from now.
      </Box>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        <Box
          component="select"
          aria-label="Group flyers by"
          value={groupBy}
          onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setGroupBy(event.target.value as GroupBy)}
          sx={{ ...editorInputSx, width: 220, height: 40 }}
        >
          <option value="home">Group by home</option>
          <option value="officer">Group by loan officer</option>
        </Box>
        <Box
          component="select"
          aria-label="Filter flyers"
          value={filter}
          onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setFilter(event.target.value as Filter)}
          sx={{ ...editorInputSx, width: 240, height: 40 }}
        >
          <option value="active">Live flyers</option>
          <option value="expired">Expired flyers</option>
          <option value="shared">Homes with 2+ loan officers</option>
          <option value="all">All flyers</option>
        </Box>
        <Box
          component="input"
          type="search"
          aria-label="Search flyers"
          placeholder="Search address, MLS, Realtor, loan officer"
          value={query}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
          sx={{ ...editorInputSx, width: 340, maxWidth: '100%', height: 40 }}
        />
      </Box>

      <Box sx={{ overflowX: 'auto', bgcolor: '#fff', border: `1px solid ${editorColors.line}`, borderRadius: '8px' }}>
        <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              {[groupBy === 'home' ? 'Loan officer' : 'Home', ...HEADERS].map((label) => (
                <Box component="th" key={label} sx={{ ...cellSx, textAlign: 'left', fontWeight: 700, bgcolor: editorColors.bg, whiteSpace: 'nowrap' }}>
                  {label}
                </Box>
              ))}
            </tr>
          </thead>
          <tbody>
            {groupBy === 'home'
              ? homes.map((group) => (
                  <Fragment key={group.key}>
                    <GroupHeader
                      photo={group.photo}
                      title={group.address}
                      sub={[
                        group.mlsNumber ? `MLS ${group.mlsNumber}` : null,
                        money(group.listPrice),
                        `${plural(group.flyers.length, 'flyer')} shown`,
                        `${group.activeCount} live`,
                        `${group.views} views`,
                        group.nextExpiry ? `next expires ${relativeTo(group.nextExpiry, now)}` : 'none live',
                        group.realtors.length ? `Realtor: ${group.realtors.map((realtor) => realtor.name).join(', ')}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                    {group.flyers.map((row) => (
                      <tr key={row.id}>
                        <Box component="td" sx={{ ...cellSx, pl: 3 }}>
                          <Box sx={{ fontWeight: 600 }}>{row.loName ?? '(no name)'}</Box>
                          {row.loSlug ? (
                            <Box component="a" href={`/lo/${row.loSlug}`} target="_blank" rel="noopener" sx={{ color: editorColors.blue }}>
                              /lo/{row.loSlug}
                            </Box>
                          ) : null}
                        </Box>
                        <FlyerCells row={row} now={now} />
                      </tr>
                    ))}
                  </Fragment>
                ))
              : officers.map((officer) => (
                  <Fragment key={officer.profileId}>
                    <GroupHeader
                      photo={null}
                      title={officer.name ?? '(no name)'}
                      link={officer.slug}
                      sub={[
                        `${plural(officer.flyers.length, 'flyer')} shown`,
                        `${officer.activeCount} live`,
                        `${officer.views} views`,
                        officer.nextExpiry ? `next expires ${relativeTo(officer.nextExpiry, now)}` : 'none live',
                        officer.loLive ? null : 'LO page not live',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                    {officer.flyers.map((row) => (
                      <tr key={row.id}>
                        <Box component="td" sx={{ ...cellSx, pl: 3, minWidth: 220 }}>
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                            {row.photo ? (
                              <Box component="img" src={row.photo} alt="" sx={{ width: 48, height: 34, objectFit: 'cover', borderRadius: '4px', flex: '0 0 auto' }} />
                            ) : null}
                            <Box>
                              <Box sx={{ fontWeight: 600 }}>{row.address}</Box>
                              <Box sx={{ color: editorColors.muted }}>
                                {[row.mlsNumber ? `MLS ${row.mlsNumber}` : null, row.officersOnHome > 1 ? `${row.officersOnHome} LOs on this home` : null]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Box>
                            </Box>
                          </Box>
                        </Box>
                        <FlyerCells row={row} now={now} />
                      </tr>
                    ))}
                  </Fragment>
                ))}
            {empty ? (
              <tr>
                <Box component="td" colSpan={10} sx={{ ...cellSx, color: editorColors.muted }}>
                  No flyers match.
                </Box>
              </tr>
            ) : null}
          </tbody>
        </Box>
      </Box>
    </>
  );
}
