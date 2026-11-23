'use client'

import React from 'react'
import { Toaster } from 'react-hot-toast'

export default function AppToaster() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={10}
      toastOptions={{
        duration: 3500,
        style: {
          borderRadius: '16px',
          background: '#FFFFFF',
          color: '#0F172A',
          boxShadow: '0 12px 35px -4px rgba(15, 23, 42, 0.15), 0 4px 6px -2px rgba(15, 23, 42, 0.05)',
          border: '1px solid #E2E8F0',
          padding: '12px 18px',
          fontFamily: 'var(--font-inter), sans-serif',
          fontSize: '13px',
          fontWeight: '600',
        },
      }}
    />
  )
}
