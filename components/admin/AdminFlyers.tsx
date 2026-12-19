'use client';

import { Box } from '@mui/material';
import { Fragment, useMemo, useState, useSyncExternalStore } from 'react';
import { editorColors, editorInputSx } from '@/components/lo/editor/ui';
import type { AdminFlyerList, AdminFlyerProperty, AdminFlyerRealtor } from '@/lib/admin/flyers';

type Filter = 'active' | 'expired' | 'shared' | 'all';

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

export function AdminFlyers({ list, nowIso }: { list: AdminFlyerList; nowIso: string }) {
  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const [filter, setFilter] = useState<Filter>('active');
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return list.properties
      .map((group) => {
        let flyers = group.flyers;
        if (filter === 'active') flyers = flyers.filter((row) => row.active);
        if (filter === 'expired') flyers = flyers.filter((row) => !row.active);
        return { ...group, flyers };
      })
      .filter((group) => group.flyers.length > 0)
      .filter((group) => filter !== 'shared' || new Set(group.flyers.map((row) => row.profileId)).size > 1)
      .filter((group) => matches(group, needle));
  }, [list.properties, filter, query]);

  const { totals } = list;

  return (
    <>
      <Box sx={{ color: editorColors.muted, fontSize: 13, mb: 1 }}>
        {totals.flyers} flyers ({totals.active} live) on {totals.properties} homes. {totals.sharedProperties} {totals.sharedProperties === 1 ? 'home is' : 'homes are'} promoted by more than one
        loan officer; each officer&apos;s flyer expires on its own clock. Views are every flyer view since it was published.
      </Box>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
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
              {['Loan officer', 'Realtor', 'Status', 'Published', 'Expires', 'Views', 'QR scans', 'Last 7 days', 'Last view', 'Flyer'].map((label) => (
                <Box component="th" key={label} sx={{ ...cellSx, textAlign: 'left', fontWeight: 700, bgcolor: editorColors.bg, whiteSpace: 'nowrap' }}>
                  {label}
                </Box>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group.key}>
                <tr>
                  <Box component="td" colSpan={10} sx={{ ...cellSx, bgcolor: editorColors.blueTint, borderTop: `2px solid ${editorColors.line}` }}>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                      {group.photo ? (
                        <Box component="img" src={group.photo} alt="" sx={{ width: 64, height: 44, objectFit: 'cover', borderRadius: '4px', flex: '0 0 auto' }} />
                      ) : null}
                      <Box>
                        <Box sx={{ fontWeight: 700, fontSize: 14 }}>{group.address}</Box>
                        <Box sx={{ color: editorColors.muted }}>
                          {[
                            group.mlsNumber ? `MLS ${group.mlsNumber}` : null,
                            money(group.listPrice),
                            `${group.flyers.length} ${group.flyers.length === 1 ? 'flyer' : 'flyers'} shown`,
                            `${group.activeCount} live`,
                            `${group.views} views`,
                            group.nextExpiry ? `next expires ${relativeTo(group.nextExpiry, now)}` : 'none live',
                            group.realtors.length ? `Realtor: ${group.realtors.map((realtor) => realtor.name).join(', ')}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                </tr>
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
                    </Box>
                    <Box component="td" sx={cellSx}>{row.views}</Box>
                    <Box component="td" sx={cellSx}>{row.qrScans}</Box>
                    <Box component="td" sx={cellSx}>{row.views7}</Box>
                    <Box component="td" sx={{ ...cellSx, whiteSpace: 'nowrap' }}>
                      {row.lastViewAt ? relativeTo(row.lastViewAt, now) : '-'}
                    </Box>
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
                  </tr>
                ))}
              </Fragment>
            ))}
            {groups.length === 0 ? (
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
