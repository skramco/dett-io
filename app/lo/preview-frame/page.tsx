import type { Metadata } from 'next';
import { LoFlowFrame } from '@/components/lo/editor/LoFlowFrame';
import { PreviewFrame } from '@/components/lo/editor/PreviewFrame';

export const metadata: Metadata = {
  title: 'Loan officer preview',
  robots: { index: false, follow: false },
};

export default function LoPreviewFramePage() {
  return (
    <LoFlowFrame>
      <PreviewFrame />
    </LoFlowFrame>
  );
}
