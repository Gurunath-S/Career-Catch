'use client'

import React from 'react'
import Link from 'next/link'
import { ChatCircleDots, EnvelopeSimple, PhoneCall } from '@phosphor-icons/react'

export function StoreSupportStrip() {
  const items = [
    {
      icon: ChatCircleDots,
      title: 'Need Help Choosing?',
      desc: 'Chat with our team for book editions, combo packs, and study material guidance.',
      cta: 'Ask an Advisor',
      href: '/contact',
      external: false,
    },
    {
      icon: EnvelopeSimple,
      title: 'Write To Us',
      desc: 'Questions about your demo order or study materials? We reply within 24 hours.',
      cta: 'Mail Us',
      href: 'mailto:hello@careercatch.in',
      external: true,
    },
    {
      icon: PhoneCall,
      title: 'Contact Us',
      desc: 'Reach out to the CareerCatch team for bulk college or campus book orders.',
      cta: 'Explore Now',
      href: '/contact',
      external: false,
    },
  ]

  return (
    <section className="bg-white border-t border-slate-200 py-14 sm:py-16 font-['Inter']">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="font-['Plus_Jakarta_Sans'] text-xl sm:text-2xl font-extrabold text-slate-900">
          Looking for Support?
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1.5 mb-10">
          Get in Touch With Us — Our Team Is Here to Support You.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="flex flex-col items-center px-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-900 flex items-center justify-center mb-4">
                  <Icon size={24} weight="bold" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">{item.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-3 max-w-[240px]">
                  {item.desc}
                </p>
                {item.external ? (
                  <a
                    href={item.href}
                    className="text-xs font-extrabold text-[#0056D2] hover:underline"
                  >
                    {item.cta}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    className="text-xs font-extrabold text-[#0056D2] hover:underline"
                  >
                    {item.cta}
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
