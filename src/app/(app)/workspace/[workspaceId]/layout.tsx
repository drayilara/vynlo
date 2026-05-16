import { redirect } from 'next/navigation';
import { WorkspaceProvider } from '@/lib/workspace/WorkspaceProvider';
import { getBillingState } from '@/lib/billing/queries';

interface WorkspaceLayoutProps {
  children: React.ReactNode;
  params: Promise<{ workspaceId: string }>;
}

export default async function WorkspaceLayout({ children, params }: WorkspaceLayoutProps) {
  const { workspaceId } = await params;

  // Fresh users (no trial, no subscription ever) must activate first.
  // Users with expired trials or revoked subs are NOT blocked — they may have assets.
  const billingState = await getBillingState(workspaceId);
  if (billingState.type === 'none') {
    redirect(`/workspace/${workspaceId}/activate`);
  }

  return (
    <WorkspaceProvider workspaceId={workspaceId}>
      {children}
    </WorkspaceProvider>
  );
}
