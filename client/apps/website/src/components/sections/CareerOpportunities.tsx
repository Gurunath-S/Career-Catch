"use client"

import { motion, useReducedMotion } from 'motion/react'
import {
  Code,
  ChartLine,
  Brain,
  Cloud,
  Layout,
  DeviceMobile,
  Buildings,
} from '@phosphor-icons/react'
import { HIRING_PARTNERS } from '@/lib/constants'

interface AlumniPlacement {
  name: string
  initials: string
  role: string
  company: string
}

interface DomainOutcome {
  domain: string
  project: string
  icon: typeof Code
  alumni: AlumniPlacement[]
}

const ALUMNI_BY_DOMAIN: DomainOutcome[] = [
  {
    domain: 'Full Stack Development',
    project: 'E-Commerce Platform',
    icon: Code,
    alumni: [
      { name: 'Rahul Verma', initials: 'RV', role: 'Software Engineer', company: 'Razorpay' },
      { name: 'Pooja Gupta', initials: 'PG', role: 'Full Stack SDE', company: 'TCS' },
    ],
  },
  {
    domain: 'Data & Analytics',
    project: 'Data Analytics Dashboard',
    icon: ChartLine,
    alumni: [
      { name: 'Anjali Desai', initials: 'AD', role: 'Data Analyst', company: 'Swiggy' },
      { name: 'Siddharth Rao', initials: 'SR', role: 'BI Engineer', company: 'Infosys' },
    ],
  },
  {
    domain: 'AI & Machine Learning',
    project: 'ML Recommendation Engine',
    icon: Brain,
    alumni: [
      { name: 'Nikhil Sharma', initials: 'NS', role: 'Data Engineer', company: 'Amazon' },
      { name: 'Divya Menon', initials: 'DM', role: 'ML Associate', company: 'Accenture' },
    ],
  },
  {
    domain: 'Cloud & DevOps',
    project: 'DevOps CI/CD Pipeline',
    icon: Cloud,
    alumni: [
      { name: 'Rohan Kulkarni', initials: 'RK', role: 'Cloud Engineer', company: 'Microsoft' },
      { name: 'Karan Malhotra', initials: 'KM', role: 'DevOps Engineer', company: 'Wipro' },
    ],
  },
  {
    domain: 'Frontend Engineering',
    project: 'Developer Portfolio Builder',
    icon: Layout,
    alumni: [
      { name: 'Karthik Nair', initials: 'KN', role: 'Frontend Developer', company: 'CRED' },
      { name: 'Neha Joshi', initials: 'NJ', role: 'UI Engineer', company: 'Flipkart' },
    ],
  },
  {
    domain: 'Mobile & Product Design',
    project: 'Mobile Banking App',
    icon: DeviceMobile,
    alumni: [
      { name: 'Vivek Nair', initials: 'VN', role: 'Mobile Developer', company: 'PhonePe' },
      { name: 'Meera Iyer', initials: 'MI', role: 'UX Designer', company: 'Atlassian' },
    ],
  },
]

export default function CareerOpportunities() {
  const prefersReduced = useReducedMotion()

  return (
    <section
      id="careers"
      className="py-20 md:py-28 bg-white text-slate-800 border-b border-slate-200/80"
    >
      <div className="container max-w-6xl">
        {/* Centered Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-eyebrow mb-2">Alumni Outcomes</p>
          <h2 className="font-['Plus_Jakarta_Sans'] text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#101B3C] mb-4">
            Where CareerCatch Alumni Work
          </h2>
          <p className="font-['Inter'] text-base md:text-lg text-slate-600 leading-relaxed">
            Graduates who built real-world capstone projects across our engineering, data, cloud, mobile, and design tracks now work across leading tech teams.
          </p>
        </div>

        {/* Domain-to-Placement Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
          {ALUMNI_BY_DOMAIN.map((item, idx) => {
            const Icon = item.icon
            return (
              <motion.div
                key={item.domain}
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-2xl bg-white border border-slate-200/90 p-6 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-600/5 transition-all duration-200 flex flex-col justify-between"
              >
                {/* Domain & Project Header */}
                <div className="flex items-start gap-3.5 pb-4 mb-4 border-b border-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-[#F0F6FF] border border-[#BFDBFE]/80 text-[#155EEF] flex items-center justify-center shrink-0">
                    <Icon size={20} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-['Plus_Jakarta_Sans'] text-base font-extrabold text-[#101B3C] leading-snug">
                      {item.domain}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      Project: <span className="font-semibold text-slate-700">{item.project}</span>
                    </p>
                  </div>
                </div>

                {/* Placed Alumni List */}
                <div className="space-y-3">
                  {item.alumni.map((person) => (
                    <div
                      key={person.name}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]/70 text-[#155EEF] text-xs font-bold flex items-center justify-center shrink-0">
                          {person.initials}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-900 block truncate">
                            {person.name}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate">
                            {person.role}
                          </span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200/80 text-[11px] font-bold text-[#101B3C] shrink-0">
                        <Buildings size={12} className="text-[#155EEF]" />
                        {person.company}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Minimal Alumni Companies Strip */}
        <div className="pt-8 border-t border-slate-100">
          <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-400 mb-6">
            Companies Where Our Alumni Work
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3 items-center">
            {HIRING_PARTNERS.map((slug) => (
              <div
                key={slug}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50/70 border border-slate-200/70"
              >
                <img
                  src={`https://cdn.simpleicons.org/${slug}/0F172A`}
                  alt={slug}
                  className="h-5 w-auto max-w-16 object-contain opacity-80"
                  loading="lazy"
                  decoding="async"
                />
                <span className="text-[10px] text-slate-600 font-semibold capitalize mt-1.5">
                  {slug}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
