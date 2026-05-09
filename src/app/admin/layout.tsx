import '../design-system/colors_and_type.css';
import { AuthProvider } from '@/lib/auth/AuthProvider';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      {children}
    </AuthProvider>
  );
}
