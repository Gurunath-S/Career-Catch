'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import {
  Code,
  ChartLine,
  PenNib,
  Cloud,
  Brain,
  ArrowRight,
  CheckCircle,
  Briefcase,
  TrendUp,
  CaretDown,
  TerminalWindow,
} from '@phosphor-icons/react'

interface Domain {
  id: string
  num: string
  title: string
  badge: string
  icon: typeof Code
  description: string
  salaryRange: string
  openings: string
  capstone: string
  skills: string[]
  roles: string[]
  href: string
}

const DOMAINS: Domain[] = [
  {
    id: 'software',
    num: '01',
    title: 'Software Development',
    badge: 'Highest Hiring Volume',
    icon: Code,
    description:
      'Build production-grade distributed systems, scalable microservices, and modern web applications that handle real enterprise traffic.',
    salaryRange: '₹12 – 24 LPA',
    openings: '1,400+ Active Roles',
    capstone:
      'Distributed Multi-Tenant SaaS with Redis Caching, Kafka Queues & Docker Deployments',
    skills: [
      'React 19',
      'Next.js',
      'Node.js',
      'TypeScript',
      'PostgreSQL',
      'System Design',
      'Redis',
      'Docker',
    ],
    roles: ['Full Stack SDE', 'Backend Engineer', 'Frontend Specialist', 'API Architect'],
    href: '/courses?category=Full+Stack',
  },
  {
    id: 'ai',
    num: '02',
    title: 'AI & Machine Learning',
    badge: 'Fastest Growing Field',
    icon: Brain,
    description:
      'Train deep neural networks, fine-tune open-source LLMs, and architect end-to-end Retrieval Augmented Generation (RAG) applications.',
    salaryRange: '₹14 – 28 LPA',
    openings: '850+ Active Roles',
    capstone:
      'Enterprise RAG Agent with Vector Search, Local LLM Inference & Autonomous Tool Calling',
    skills: [
      'PyTorch',
      'TensorFlow',
      'LLMs & RAG',
      'LangChain',
      'Computer Vision',
      'Hugging Face',
      'Vector DBs',
      'Python',
    ],
    roles: ['ML Engineer', 'AI Research Dev', 'Generative AI Specialist', 'NLP Engineer'],
    href: '/courses?category=Data+Science',
  },
  {
    id: 'data',
    num: '03',
    title: 'Data & Analytics',
    badge: 'Critical Enterprise Need',
    icon: ChartLine,
    description:
      'Engineer high-throughput data lakes, automate ETL pipelines, and translate terabytes of raw logs into strategic business forecasting.',
    salaryRange: '₹10 – 20 LPA',
    openings: '980+ Active Roles',
    capstone:
      'Real-Time Streaming Analytics Pipeline with Apache Spark, BigQuery & Looker Dashboards',
    skills: [
      'Python',
      'SQL / BigQuery',
      'Pandas',
      'Apache Spark',
      'Power BI',
      'ETL Pipelines',
      'Snowflake',
      'dbt',
    ],
    roles: ['Data Engineer', 'Analytics Specialist', 'BI Developer', 'Data Strategist'],
    href: '/courses?category=Data+Science',
  },
  {
    id: 'cloud',
    num: '04',
    title: 'Cloud & DevOps',
    badge: 'Zero-Downtime Infra',
    icon: Cloud,
    description:
      'Automate containerized build pipelines, configure multi-region cloud security, and maintain 99.99% availability with Infrastructure as Code.',
    salaryRange: '₹12 – 26 LPA',
    openings: '760+ Active Roles',
    capstone:
      'Multi-Region Kubernetes Cluster with Terraform IaC, Prometheus Monitoring & ArgoCD GitOps',
    skills: [
      'AWS Solutions',
      'Kubernetes',
      'Docker',
      'Terraform',
      'CI/CD Pipelines',
      'Linux Kernel',
      'Grafana',
      'ArgoCD',
    ],
    roles: [
      'DevOps Engineer',
      'Cloud Architect',
      'Site Reliability Engineer (SRE)',
      'Platform Engineer',
    ],
    href: '/courses?category=Cloud+Computing',
  },
  {
    id: 'design',
    num: '05',
    title: 'Product & UI/UX Design',
    badge: 'Human-Centered Systems',
    icon: PenNib,
    description:
      'Craft intuitive, accessible digital experiences backed by cognitive psychology, iterative user testing, and scalable design token systems.',
    salaryRange: '₹9 – 18 LPA',
    openings: '620+ Active Roles',
    capstone:
      'Complete Design System in Figma with Multi-Platform Tokens, Micro-Interactions & Usability Testing Report',
    skills: [
      'Figma Pro',
      'Design Systems',
      'UX Research',
      'Wireframing',
      'Prototyping',
      'WCAG Accessibility',
      'Micro-interactions',
      'Usability Testing',
    ],
    roles: [
      'Product Designer',
      'UI/UX Specialist',
      'Design Systems Lead',
      'Interaction Architect',
    ],
    href: '/courses?category=UI%2FUX+Design',
  },
]

export default function IndustrySkills() {
  const [activeId, setActiveId] = useState<string>('software')
  const prefersReduced = useReducedMotion()

  return (
    <section
      id="skills"
      className="py-20 md:py-28 bg-white text-[#101B3C] border-b border-slate-200/80"
    >
      <div className="container max-w-6xl">
        {/* Clean Split Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F0F6FF] border border-[#BFDBFE] text-[#155EEF] text-xs font-bold uppercase tracking-wider mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#155EEF]" />
              Curated Competencies
            </span>
            <h2 className="font-['Plus_Jakarta_Sans'] text-3xl md:text-5xl font-extrabold tracking-tight text-[#101B3C] mb-3">
              Skills Employers Actually Want
            </h2>
            <p className="font-['Inter'] text-base md:text-lg text-slate-600 leading-relaxed">
              Our curricula map directly to live engineering vacancy requirements across top tech hubs. Explore each discipline below.
            </p>
          </div>

          <div className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#F0F6FF] border border-[#BFDBFE]/80 self-start lg:self-auto shrink-0">
            <Briefcase size={20} weight="duotone" className="text-[#155EEF]" />
            <div>
              <span className="font-['Plus_Jakarta_Sans'] text-base font-extrabold text-[#101B3C] block leading-tight">
                4,600+ Live Roles
              </span>
              <span className="text-[11px] font-medium text-slate-600">
                Mapped across 5 core tracks
              </span>
            </div>
          </div>
        </div>

        {/* Hairline Expandable Discipline Directory */}
        <div className="border-y border-slate-200 divide-y divide-slate-200">
          {DOMAINS.map((domain) => {
            const isOpen = domain.id === activeId
            const Icon = domain.icon

            return (
              <div
                key={domain.id}
                className={`transition-colors duration-200 ${
                  isOpen ? 'bg-[#F0F6FF]/60' : 'bg-white hover:bg-slate-50/70'
                }`}
              >
                {/* Row Header — Always Scannable */}
                <button
                  type="button"
                  onClick={() => setActiveId(domain.id)}
                  aria-expanded={isOpen}
                  className="w-full text-left py-5 sm:py-6 px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono text-xs font-bold text-slate-400 hidden sm:inline w-6 shrink-0">
                      {domain.num}
                    </span>

                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 transition-colors ${
                        isOpen
                          ? 'bg-[#155EEF] text-white border-[#155EEF]'
                          : 'bg-[#F0F6FF] text-[#155EEF] border-[#BFDBFE]/80'
                      }`}
                    >
                      <Icon size={22} weight="duotone" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-['Plus_Jakarta_Sans'] text-lg sm:text-xl font-extrabold text-[#101B3C] tracking-tight">
                          {domain.title}
                        </h3>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F0F6FF] border border-[#BFDBFE] text-[#155EEF]">
                          {domain.badge}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500 font-medium md:hidden">
                        <span>{domain.salaryRange}</span>
                        <span>·</span>
                        <span>{domain.openings}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 shrink-0">
                    <div className="hidden md:flex items-center gap-6 text-right">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Starting Package
                        </span>
                        <span className="font-['Plus_Jakarta_Sans'] text-sm font-bold text-[#101B3C] inline-flex items-center gap-1">
                          <TrendUp size={14} className="text-emerald-600" />
                          {domain.salaryRange}
                        </span>
                      </div>
                      <div className="w-36">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Hiring Demand
                        </span>
                        <span className="font-['Plus_Jakarta_Sans'] text-sm font-bold text-[#155EEF]">
                          {domain.openings}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-200 ${
                        isOpen
                          ? 'bg-[#155EEF] border-[#155EEF] text-white rotate-180'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      <CaretDown size={14} weight="bold" />
                    </div>
                  </div>
                </button>

                {/* Expanded Specification Drawer */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 sm:px-6 pb-7 pt-2 sm:pl-[84px] grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                        {/* Overview + Target Roles */}
                        <div className="lg:col-span-5 space-y-4">
                          <p className="font-['Inter'] text-sm text-slate-600 leading-relaxed">
                            {domain.description}
                          </p>

                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                              Target Engineering Roles
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {domain.roles.map((role) => (
                                <span
                                  key={role}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[#101B3C] text-xs font-semibold border border-slate-200/90"
                                >
                                  <CheckCircle size={13} weight="fill" className="text-emerald-600" />
                                  {role}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="pt-1">
                            <Link
                              href={domain.href}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#124BBF] text-white font-semibold text-xs sm:text-sm transition-colors"
                            >
                              <span>Explore {domain.title} Tracks</span>
                              <ArrowRight size={14} weight="bold" />
                            </Link>
                          </div>
                        </div>

                        {/* Tech Stack + Capstone Deliverable */}
                        <div className="lg:col-span-7 space-y-4">
                          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#BFDBFE]/80">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#155EEF]">
                                Production Tech Stack
                              </span>
                              <span className="text-[11px] font-semibold text-slate-400">
                                {domain.skills.length} Core Tools
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {domain.skills.map((skill) => (
                                <span
                                  key={skill}
                                  className="px-3 py-1.5 rounded-lg bg-[#F0F6FF] border border-[#BFDBFE]/70 text-[#101B3C] font-['Plus_Jakarta_Sans'] font-bold text-xs"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 flex items-start gap-3.5">
                            <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#155EEF] border border-[#BFDBFE]/70 flex items-center justify-center shrink-0 mt-0.5">
                              <TerminalWindow size={18} weight="duotone" />
                            </div>
                            <div>
                              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                                Capstone Deliverable
                              </span>
                              <h4 className="font-['Plus_Jakarta_Sans'] font-bold text-sm sm:text-base text-[#101B3C] leading-snug mb-1">
                                {domain.capstone}
                              </h4>
                              <p className="text-xs text-slate-500 leading-relaxed font-['Inter']">
                                Tested with automated CI checks, benchmarked for production reliability, and deployed live to a public URL.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
