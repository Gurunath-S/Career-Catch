import type { Course } from '@careercatch/shared-types'

export interface CareerRoleDef {
  label: string
  description: string
  matchCategories: string[]
  matchKeywords: string[]
}

export const CAREER_ROLES: CareerRoleDef[] = [
  {
    label: 'Full Stack Developer',
    description: 'Build complete web applications across React/Next.js frontends, APIs, and databases.',
    matchCategories: ['full stack', 'development'],
    matchKeywords: ['full stack', 'react', 'node.js', 'next.js', 'postgresql', 'rest apis'],
  },
  {
    label: 'Frontend Engineer',
    description: 'Architect fast, accessible user interfaces and modern component systems.',
    matchCategories: ['full stack', 'development'],
    matchKeywords: ['react', 'next.js', 'frontend', 'typescript', 'javascript', 'websockets'],
  },
  {
    label: 'Backend Developer',
    description: 'Design scalable APIs, microservices, caching layers, and relational data models.',
    matchCategories: ['full stack', 'development', 'cloud'],
    matchKeywords: ['node.js', 'microservices', 'postgresql', 'redis', 'rest apis', 'api', 'backend'],
  },
  {
    label: 'Data Scientist',
    description: 'Analyze complex datasets, build statistical models, and surface business insights.',
    matchCategories: ['data science'],
    matchKeywords: ['data science', 'data analysis', 'python', 'pandas', 'sql', 'tableau', 'matplotlib'],
  },
  {
    label: 'Machine Learning Engineer',
    description: 'Train, evaluate, and productionize machine learning and deep learning pipelines.',
    matchCategories: ['data science'],
    matchKeywords: [
      'machine learning',
      'deep learning',
      'neural networks',
      'tensorflow',
      'scikit-learn',
      'supervised learning',
      'transformers',
      'ai',
    ],
  },
  {
    label: 'UI / UX Designer',
    description: 'Craft intuitive user flows, wireframes, prototypes, and scalable design systems.',
    matchCategories: ['ui/ux design', 'design'],
    matchKeywords: ['ui/ux', 'figma', 'design systems', 'wireframing', 'prototyping', 'user research'],
  },
  {
    label: 'Cloud Architect',
    description: 'Design resilient, secure cloud infrastructure and serverless architectures.',
    matchCategories: ['cloud computing', 'cloud & devops'],
    matchKeywords: ['aws', 'cloud', 'lambda', 'vpc', 'iam', 'ec2', 's3'],
  },
  {
    label: 'DevOps Engineer',
    description: 'Automate CI/CD pipelines, container orchestration, and observability at scale.',
    matchCategories: ['devops', 'cloud & devops'],
    matchKeywords: ['devops', 'ci/cd', 'docker', 'kubernetes', 'terraform', 'github actions', 'monitoring'],
  },
  {
    label: 'Cybersecurity Analyst',
    description: 'Protect applications, cloud networks, and data against modern security threats.',
    matchCategories: ['cybersecurity'],
    matchKeywords: ['cybersecurity', 'security', 'iam', 'threat', 'network'],
  },
  {
    label: 'Mobile App Developer',
    description: 'Build cross-platform iOS and Android apps with smooth native performance.',
    matchCategories: ['mobile', 'mobile development'],
    matchKeywords: ['flutter', 'react native', 'ios', 'android', 'mobile'],
  },
]

function buildCourseHaystack(course: Course): string {
  return [
    course.title,
    course.category,
    course.description,
    ...(course.skills || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

export function doesCourseMatchCategory(course: Course, category: string): boolean {
  const reqCat = category.trim().toLowerCase()
  if (!reqCat || reqCat === 'all') return true
  const courseCat = (course.category || '').toLowerCase()
  if (reqCat === 'cloud') {
    return courseCat.includes('cloud') || courseCat.includes('devops')
  }
  return courseCat.includes(reqCat) || reqCat.includes(courseCat)
}

export function doesCourseMatchSkill(course: Course, skill: string): boolean {
  const target = skill.trim().toLowerCase()
  if (!target) return true
  const haystack = buildCourseHaystack(course)
  if (haystack.includes(target)) return true

  // Also match individual meaningful tokens if phrase has separators like " & "
  const parts = target
    .split(/[\s,&/]+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 2 && !['and', 'with', 'for', 'the'].includes(p))
  return parts.some((part) => haystack.includes(part))
}

export function doesCourseMatchRole(course: Course, roleLabelOrDef: string | CareerRoleDef): boolean {
  const roleDef =
    typeof roleLabelOrDef === 'string'
      ? findCareerRole(roleLabelOrDef)
      : roleLabelOrDef

  const haystack = buildCourseHaystack(course)
  const courseCat = (course.category || '').toLowerCase()

  if (roleDef) {
    // Prefer keyword specificity for narrower roles like Frontend / Backend / ML Engineer
    const hasKeywordMatch = roleDef.matchKeywords.some((kw) => haystack.includes(kw))
    const hasCategoryMatch = roleDef.matchCategories.some(
      (cat) => courseCat.includes(cat) || cat.includes(courseCat)
    )
    // For roles where keywords differentiate (e.g. ML Engineer vs Data Scientist), require keyword match if available;
    // otherwise match by category.
    if (roleDef.label === 'Machine Learning Engineer') {
      return (
        haystack.includes('machine learning') ||
        haystack.includes('deep learning') ||
        haystack.includes('tensorflow') ||
        haystack.includes('scikit-learn') ||
        haystack.includes('neural networks')
      )
    }
    return hasKeywordMatch || hasCategoryMatch
  }

  // Fallback for any custom role query string
  const norm = typeof roleLabelOrDef === 'string' ? roleLabelOrDef.trim().toLowerCase() : ''
  if (!norm) return true
  return haystack.includes(norm)
}

export function findCareerRole(roleQuery: string): CareerRoleDef | undefined {
  const norm = roleQuery.trim().toLowerCase()
  if (!norm) return undefined
  return CAREER_ROLES.find((r) => r.label.toLowerCase() === norm)
}

export interface DirectoryCountItem {
  name: string
  count: number
}

export function deriveCategoriesFromCourses(courses: Course[]): DirectoryCountItem[] {
  const counts = new Map<string, number>()
  for (const c of courses) {
    const cat = (c.category || '').trim()
    if (!cat) continue
    counts.set(cat, (counts.get(cat) || 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

export function deriveSkillsFromCourses(courses: Course[]): DirectoryCountItem[] {
  const counts = new Map<string, { display: string; count: number }>()
  for (const c of courses) {
    for (const rawSkill of c.skills || []) {
      const skill = rawSkill.trim()
      if (!skill) continue
      const key = skill.toLowerCase()
      const existing = counts.get(key)
      if (existing) {
        existing.count += 1
      } else {
        counts.set(key, { display: skill, count: 1 })
      }
    }
  }
  return Array.from(counts.values())
    .map(({ display, count }) => ({ name: display, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

export function deriveRolesFromCourses(courses: Course[]): { role: CareerRoleDef; count: number }[] {
  return CAREER_ROLES.map((role) => ({
    role,
    count: courses.filter((c) => doesCourseMatchRole(c, role)).length,
  })).filter((entry) => entry.count > 0)
}
