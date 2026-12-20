"use client"

import { motion, useReducedMotion } from 'motion/react'
import { CheckCircle } from '@phosphor-icons/react'

const ROWS = [
  {
    imageLeft: true,
    image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80',
    imageAlt: 'Learners joining live mentor-led cohorts with automatic class recordings',
    headline: 'Long-Duration Live Cohorts & Automatic Recordings',
    body: 'Commit to real mastery over 6 to 12 months with scheduled live mentor classes—and never fall behind. Every completed live session is automatically recorded and organized into your course archive, alongside dedicated self-paced recorded tracks.',
    points: ['6–12 month structured live cohorts', 'Automatic HD recordings of every past live class', 'Join ongoing cohorts and unlock prior recordings instantly'],
  },
  {
    imageLeft: false,
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80',
    imageAlt: 'Career preparation and portfolio building',
    headline: 'Job-Ready Portfolios & Career Preparation',
    body: 'Move beyond passive watching. Build production-grade capstone projects, prepare for technical interviews, and earn verified credentials that showcase real skills.',
    points: ['Portfolio-ready capstone projects', 'Resume & interview preparation', 'Verified completion credentials'],
  },
]

export default function WhyLearnWithUs() {
  const prefersReduced = useReducedMotion()
  const reveal = (delay: number) => prefersReduced ? {} : {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.65, delay, ease: [0.16, 1, 0.3, 1] as const },
  }

  return (
    <section id="why-learn" className="section-pad" style={{ background: 'var(--bg-base)' }}>
      <div className="container">
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '4.5rem' }}>
          <motion.p {...reveal(0)} className="text-eyebrow" style={{ marginBottom: '0.75rem' }}>
            Why Learn With Us
          </motion.p>
          <motion.h2 {...reveal(0.1)} className="text-display-l" style={{ color: 'var(--text-primary)' }}>
            Built for Outcomes, Not Certificates
          </motion.h2>
        </div>

        {/* Two alternating rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5rem' }}>
          {ROWS.map((row, idx) => (
            <div key={idx} style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '3.5rem',
              alignItems: 'center',
            }}>
              {/* Image */}
              <motion.div
                {...reveal(0.1)}
                style={{ order: row.imageLeft ? 0 : 1, borderRadius: 20, overflow: 'hidden', aspectRatio: '16/10' }}>
                <img src={row.image} alt={row.imageAlt}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </motion.div>

              {/* Content */}
              <div style={{ order: row.imageLeft ? 1 : 0 }}>
                <motion.h3 {...reveal(0.15)} className="text-heading"
                  style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  {row.headline}
                </motion.h3>
                <motion.p {...reveal(0.2)}
                  style={{ color: 'var(--text-secondary)', fontSize: '1.0625rem', lineHeight: 1.7, marginBottom: '1.5rem' }}>
                  {row.body}
                </motion.p>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {row.points.map((pt, i) => (
                    <motion.li key={pt} {...reveal(0.25 + i * 0.07)}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <CheckCircle size={20} color="var(--accent-primary)" weight="fill" />
                      <span style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>{pt}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
