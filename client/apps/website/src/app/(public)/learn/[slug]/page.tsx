'use client'

import React, { use } from 'react'
import CourseLearnPage from '@/app/(public)/courses/[slug]/learn/page'

export default function StandaloneLearnPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolved = use(params)
  return <CourseLearnPage params={Promise.resolve(resolved)} />
}
