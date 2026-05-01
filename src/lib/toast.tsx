'use client';

import { Toaster, toast } from 'sonner';

/**
 * Drop-in Toaster configured for the Vynlo dark theme.
 * Mount once in the root layout — provides toast rendering for the entire app.
 */
export function VynloToaster() {
  return (
    <Toaster
      position="top-center"
      closeButton
      theme="dark"
      toastOptions={{ duration: 6000 }}
    />
  );
}

/**
 * Convenience wrapper around sonner's `toast`.
 * Works anywhere — no provider/context needed.
 *
 * Usage:
 *   import { useToast } from '@/lib/toast';
 *   const { showToast } = useToast();
 *   showToast('Saved!', 'success');
 *   showToast('Check your input', 'warning');
 *   showToast('Something broke', 'error');
 *
 * Or import `toast` directly for sonner's full API:
 *   import { toast } from '@/lib/toast';
 *   toast.promise(asyncFn, { loading: '...', success: '...', error: '...' });
 */
export function useToast() {
  return {
    showToast: (message: string, type: 'error' | 'warning' | 'success' = 'error') => {
      switch (type) {
        case 'error':
          toast.error(message);
          break;
        case 'warning':
          toast.warning(message);
          break;
        case 'success':
          toast.success(message);
          break;
      }
    },
  };
}

export { toast };
