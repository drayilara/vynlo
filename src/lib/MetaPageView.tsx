'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export function MetaPageView() {
  const pathname = usePathname()

  useEffect(() => {
    if (typeof window !== 'undefined' && window.fbq) {
      // Collapse UUID segments (e.g. workspace ids) to a placeholder so content_name stays
      // low-cardinality and we don't leak workspace identifiers to Meta.
      const route = pathname.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':id')
      window.fbq('track', 'PageView', { content_name: route })
    }
  }, [pathname])

  return null
}
