import '../design-system/colors_and_type.css'
import './(onboarding).css'
import { AuthProvider } from '@/lib/auth/AuthProvider'
import { CrispIdentify } from '@/lib/crisp/CrispIdentify'

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CrispIdentify />
      {children}
    </AuthProvider>
  )
}
