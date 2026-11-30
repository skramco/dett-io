import type { PublicLoProfile } from '@/lib/lo/display';
import type { LoPickInput } from '@/lib/lo/calculatorNav';

export const LO_PREVIEW_MESSAGE = 'dett-lo-preview';
export const LO_PREVIEW_READY = 'dett-lo-preview-ready';

export interface LoPreviewFrameMessage {
  type: typeof LO_PREVIEW_MESSAGE;
  slug: string;
  profile: PublicLoProfile;
  picks: LoPickInput[];
  showDraftBanner: boolean;
}

export function isPreviewFrameMessage(value: unknown): value is LoPreviewFrameMessage {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<LoPreviewFrameMessage>;
  return (
    record.type === LO_PREVIEW_MESSAGE &&
    typeof record.slug === 'string' &&
    !!record.profile &&
    typeof record.profile === 'object' &&
    Array.isArray(record.picks)
  );
}
