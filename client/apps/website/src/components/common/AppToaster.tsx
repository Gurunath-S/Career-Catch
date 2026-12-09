'use client'

import { Toaster } from 'sonner'

export default function AppToaster() {
  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      duration={3500}
      toastOptions={{
        style: {
          borderRadius: '14px',
          fontFamily: 'var(--font-inter), sans-serif',
          fontSize: '13px',
          fontWeight: 600,
        },
      }}
    />
  )
}
