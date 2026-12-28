import 'dotenv/config'
import { PrismaClient, Role } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // 1. Seed Admin User
  const adminEmail = 'admin@careercatch.in'
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } })
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('Admin@2026', 10)
    await prisma.user.create({
      data: {
        name: 'CareerCatch Admin',
        email: adminEmail,
        passwordHash,
        role: Role.SUPER_ADMIN,
      },
    })
    console.log('✓ Admin user seeded (admin@careercatch.in)')
  }

  // 2. Seed Event Categories
  const categories = [
    { id: 'cat_cloud', name: 'Cloud & Architecture', slug: 'cloud-architecture', description: 'Cloud infrastructure & system design' },
    { id: 'cat_web', name: 'Full Stack', slug: 'full-stack', description: 'Frontend, backend, and full-stack web engineering' },
    { id: 'cat_ai', name: 'AI & Data Science', slug: 'ai-data-science', description: 'Machine learning, AI agents, and big data' },
    { id: 'cat_design', name: 'UI/UX Design', slug: 'uiux-design', description: 'Product design, user research, and prototyping' },
  ]

  for (const cat of categories) {
    await prisma.eventCategory.upsert({
      where: { id: cat.id },
      update: cat,
      create: cat,
    })
  }
  console.log('✓ Event categories seeded')

  // 3. Seed Events
  const events = [
    {
      id: 'evt_1',
      title: 'System Design at Scale: Microservices with AWS',
      slug: 'system-design-microservices-aws',
      description: 'Learn how to architect high-throughput distributed systems using AWS ECS, Redis caching, and Kafka streaming.',
      categoryId: 'cat_cloud',
      speakerName: 'Sneha Patel',
      speakerRole: 'Staff Cloud Architect',
      speakerCompany: 'AWS',
      speakerAvatar: '/images/faculty/sneha-patel.jpg',
      bannerUrl: '/images/courses/cloud-aws.jpg',
      eventDate: new Date(Date.now() + 86400000 * 2),
      duration: '90 Minutes',
      location: 'Online (Zoom Room)',
      capacity: 250,
      registeredCount: 184,
      isPublished: true,
      isFeatured: true,
      tags: ['AWS', 'Microservices', 'Distributed Systems'],
    },
    {
      id: 'evt_2',
      title: 'Cracking Modern Full-Stack Interviews in 2026',
      slug: 'cracking-fullstack-interviews-2026',
      description: 'A deep-dive into full-stack coding rounds, Next.js hydration challenges, SQL optimization, and live mock interview breakdowns.',
      categoryId: 'cat_web',
      speakerName: 'Ravi Kumar',
      speakerRole: 'Lead Software Engineer',
      speakerCompany: 'Google Alumni',
      speakerAvatar: '/images/faculty/ravi-kumar.jpg',
      bannerUrl: '/images/courses/fullstack-web.jpg',
      eventDate: new Date(Date.now() + 86400000 * 5),
      duration: '2 Hours',
      location: 'Live Stream & Q&A',
      capacity: 500,
      registeredCount: 312,
      isPublished: true,
      isFeatured: true,
      tags: ['React', 'Next.js', 'System Design', 'Interviews'],
    },
  ]

  for (const evt of events) {
    await prisma.event.upsert({
      where: { id: evt.id },
      update: evt,
      create: evt,
    })
  }
  console.log('✓ Initial events seeded')

  // 4. Seed Courses (Long-duration Live Cohorts + Auto-Recorded Archives & Self-Paced Recorded Courses)
  const courses = [
    {
      id: 1,
      title: 'Full Stack Web Development',
      slug: 'full-stack-web-development',
      description: 'A 12-month live engineering cohort covering React, Next.js, Node.js, PostgreSQL, system design, and production deployments. Every live class is automatically recorded for anytime revision.',
      category: 'Full Stack',
      instructor: 'Ravi Kumar',
      instructorAvatar: '/images/faculty/ravi-kumar.jpg',
      thumbnail: '/images/courses/fullstack-web.jpg',
      rating: 4.8,
      reviews: 312,
      duration: '12 Months • Live Cohort',
      durationMonths: 12,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Mon, Wed, Fri · 7:30 PM – 9:30 PM IST',
      level: 'BEGINNER' as const,
      price: 24999,
      originalPrice: 44999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['React', 'Node.js', 'PostgreSQL', 'Next.js', 'REST APIs'],
      isPublished: true,
    },
    {
      id: 2,
      title: 'Data Science & Machine Learning',
      slug: 'data-science-machine-learning',
      description: 'A 9-month live mentor-led program covering Python, SQL, statistical modeling, machine learning, and generative AI with automatic recordings of every live session.',
      category: 'Data Science',
      instructor: 'Priya Sharma',
      instructorAvatar: '/images/faculty/priya-sharma.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.9,
      reviews: 278,
      duration: '9 Months • Live Cohort',
      durationMonths: 9,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Tue, Thu, Sat · 8:00 PM – 10:00 PM IST',
      level: 'INTERMEDIATE' as const,
      price: 29999,
      originalPrice: 49999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['Python', 'Machine Learning', 'Pandas', 'Scikit-Learn', 'Deep Learning'],
      isPublished: true,
    },
    {
      id: 3,
      title: 'UI/UX Design Masterclass',
      slug: 'uiux-design-masterclass',
      description: 'A 6-month live studio cohort on user research, Figma design systems, prototyping, and portfolio critiques with recorded replays after every session.',
      category: 'UI/UX Design',
      instructor: 'Arjun Mehta',
      instructorAvatar: '/images/faculty/arjun-mehta.jpg',
      thumbnail: '/images/courses/uiux-design.jpg',
      rating: 4.7,
      reviews: 196,
      duration: '6 Months • Live Cohort',
      durationMonths: 6,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Sat, Sun · 11:00 AM – 1:30 PM IST',
      level: 'BEGINNER' as const,
      price: 16999,
      originalPrice: 29999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['Figma', 'Design Systems', 'Wireframing', 'User Research', 'Prototyping'],
      isPublished: true,
    },
    {
      id: 4,
      title: 'Cloud Computing with AWS',
      slug: 'cloud-computing-aws',
      description: 'An 8-month live cloud architecture cohort covering AWS core services, ECS containers, serverless Lambda, Terraform, and production high-availability labs.',
      category: 'Cloud Computing',
      instructor: 'Sneha Patel',
      instructorAvatar: '/images/faculty/sneha-patel.jpg',
      thumbnail: '/images/courses/cloud-aws.jpg',
      rating: 4.8,
      reviews: 241,
      duration: '8 Months • Live Cohort',
      durationMonths: 8,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Tue, Thu · 7:30 PM – 9:30 PM IST',
      level: 'INTERMEDIATE' as const,
      price: 22999,
      originalPrice: 39999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['AWS EC2', 'S3', 'IAM', 'Lambda', 'VPC & CloudWatch'],
      isPublished: true,
      syllabus: [
        {
          module: 'Section 1: AWS Global Infrastructure & S3 Cloud Storage',
          title: 'Section 1: AWS Global Infrastructure & S3 Cloud Storage',
          duration: '14m',
          weeks: 'Weeks 1-2',
          exercise: 'Deploy an S3 static web host with cross-region replication and lifecycle rules.',
          lectures: [
            {
              id: 's1-l1',
              title: '1. Welcome to AWS Cloud Architecture & S3 Deep Dive',
              duration: '04:43',
              preview: true,
              isPreview: true,
              description: 'Understand AWS Regions, Availability Zones, Edge Locations, and S3 bucket architecture.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-01.mp4',
            },
            {
              id: 's1-l2',
              title: '2. S3 Bucket Security, IAM Policies & Access Points',
              duration: '04:07',
              preview: true,
              isPreview: true,
              description: 'Configure S3 bucket policies, IAM role permissions, encryption at rest with KMS, and block public access.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-02.mp4',
            },
            {
              id: 's1-l3',
              title: '3. High-Performance Media Streaming & Presigned URLs',
              duration: '04:55',
              preview: false,
              isPreview: false,
              description: 'Stream video assets with HTTP 206 Partial Content byte ranges and secure presigned upload URLs.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-03.mp4',
            },
          ],
        },
        {
          module: 'Section 2: Compute, Containers & Serverless (EC2, ECS & Lambda)',
          title: 'Section 2: Compute, Containers & Serverless (EC2, ECS & Lambda)',
          duration: '14m',
          weeks: 'Weeks 3-4',
          exercise: 'Deploy containerized microservices to AWS ECS Fargate behind an Application Load Balancer.',
          lectures: [
            {
              id: 's2-l1',
              title: '4. EC2 Instance Provisioning, AMIs & User Data Scripts',
              duration: '04:43',
              preview: false,
              isPreview: false,
              description: 'Launch scalable EC2 compute instances, attach EBS volumes, and automate initialization scripts.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-01.mp4',
            },
            {
              id: 's2-l2',
              title: '5. Event-Driven Computing with AWS Lambda Functions',
              duration: '04:07',
              preview: false,
              isPreview: false,
              description: 'Write serverless functions in Node.js/Python, configure S3 trigger events, and manage concurrency.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-02.mp4',
            },
            {
              id: 's2-l3',
              title: '6. Container Orchestration with ECS Fargate & ECR',
              duration: '04:55',
              preview: false,
              isPreview: false,
              description: 'Push Docker containers to Amazon ECR and run serverless container tasks with task definitions.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-03.mp4',
            },
          ],
        },
        {
          module: 'Section 3: Networking, VPCs & High Availability',
          title: 'Section 3: Networking, VPCs & High Availability',
          duration: '14m',
          weeks: 'Weeks 5-6',
          exercise: 'Architect a multi-AZ VPC with public/private subnets and NAT Gateways.',
          lectures: [
            {
              id: 's3-l1',
              title: '7. Virtual Private Cloud (VPC), Subnets & Route Tables',
              duration: '04:43',
              preview: false,
              isPreview: false,
              description: 'Design secure network boundaries, CIDR blocks, NAT Gateways, and Network ACLs.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-01.mp4',
            },
            {
              id: 's3-l2',
              title: '8. Application Load Balancers & Auto Scaling Policies',
              duration: '04:07',
              preview: false,
              isPreview: false,
              description: 'Configure health checks, SSL termination, path-based routing, and dynamic auto-scaling.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-02.mp4',
            },
            {
              id: 's3-l3',
              title: '9. CloudWatch Monitoring, Alarms & CloudTrail Auditing',
              duration: '04:55',
              preview: false,
              isPreview: false,
              description: 'Set up real-time metric alarms, centralized log groups, and governance compliance trails.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-03.mp4',
            },
          ],
        },
        {
          module: 'Section 4: Production Capstone & Cloud Resilience',
          title: 'Section 4: Production Capstone & Cloud Resilience',
          duration: '14m',
          weeks: 'Weeks 7-8',
          exercise: 'Complete multi-tier enterprise architecture review and automated Terraform deployment.',
          lectures: [
            {
              id: 's4-l1',
              title: '10. Full-Stack Cloud Architecture Implementation',
              duration: '04:43',
              preview: false,
              isPreview: false,
              description: 'Assemble database, compute, cache, and CDN layers into a unified production deployment.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-01.mp4',
            },
            {
              id: 's4-l2',
              title: '11. Zero-Downtime Blue/Green Deployments & Multi-Region DR',
              duration: '04:07',
              preview: false,
              isPreview: false,
              description: 'Architect disaster recovery strategies with RPO/RTO SLAs and Route 53 DNS failover.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-02.mp4',
            },
            {
              id: 's4-l3',
              title: '12. AWS Cost Optimization & Well-Architected Framework',
              duration: '04:55',
              preview: false,
              isPreview: false,
              description: 'Analyze AWS Cost Explorer, compute savings plans, spot instances, and pass final review.',
              videoUrl: '/api/v1/uploads/stream/SpiderMan-03.mp4',
            },
          ],
        },
      ],
    },
    {
      id: 5,
      title: 'React & Node.js Advanced',
      slug: 'react-node-advanced',
      description: 'A 10-month live senior engineering cohort focused on distributed backends, Redis caching, microservices, WebSockets, and high-scale React performance.',
      category: 'Full Stack',
      instructor: 'Kiran Rao',
      instructorAvatar: '/images/faculty/kiran-rao.jpg',
      thumbnail: '/images/courses/react-node.jpg',
      rating: 4.9,
      reviews: 389,
      duration: '10 Months • Live Cohort',
      durationMonths: 10,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Mon, Wed, Fri · 8:30 PM – 10:00 PM IST',
      level: 'ADVANCED' as const,
      price: 27999,
      originalPrice: 49999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['Advanced React Patterns', 'Microservices', 'Docker', 'Redis', 'WebSockets'],
      isPublished: true,
    },
    {
      id: 6,
      title: 'DevOps & CI/CD Pipeline',
      slug: 'devops-cicd-pipeline',
      description: 'A 6-month live DevOps & SRE cohort covering Docker, Kubernetes clusters, GitHub Actions, Terraform IaC, and observability.',
      category: 'DevOps',
      instructor: 'Amit Singh',
      instructorAvatar: '/images/faculty/amit-singh.jpg',
      thumbnail: '/images/courses/devops-cicd.jpg',
      rating: 4.7,
      reviews: 167,
      duration: '6 Months • Live Cohort',
      durationMonths: 6,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Sat, Sun · 6:00 PM – 8:30 PM IST',
      level: 'INTERMEDIATE' as const,
      price: 19999,
      originalPrice: 34999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['Docker', 'Kubernetes', 'GitHub Actions', 'Terraform', 'Monitoring'],
      isPublished: true,
    },
    {
      id: 7,
      title: 'Programming for Everybody (Getting Started with Python)',
      slug: 'programming-for-everybody-python',
      description: 'A self-paced recorded foundation track teaching Python fundamentals, data structures, and automation scripts.',
      category: 'Data Science',
      instructor: 'Charles Severance',
      instructorAvatar: '/images/faculty/ravi-kumar.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.8,
      reviews: 43280,
      duration: '3 Months • Recorded',
      durationMonths: 3,
      deliveryMode: 'RECORDED' as const,
      scheduleSummary: 'Self-Paced Recorded Classes',
      level: 'BEGINNER' as const,
      price: 3499,
      originalPrice: 6999,
      partner: 'University of Michigan',
      certificateType: 'Course',
      skills: ['Python Syntax', 'Data Structures', 'Conditional Execution', 'Loops & Iterations'],
      isPublished: true,
    },
    {
      id: 8,
      title: 'Google Data Analytics Professional Certificate',
      slug: 'google-data-analytics',
      description: 'A 6-month live cohort & lab program covering SQL, spreadsheets, Tableau dashboards, and R programming with auto-recorded class archives.',
      category: 'Data Science',
      instructor: 'Google Career Certificates Staff',
      instructorAvatar: '/images/faculty/priya-sharma.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.8,
      reviews: 142500,
      duration: '6 Months • Live Cohort',
      durationMonths: 6,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Tue, Thu · 7:00 PM – 9:00 PM IST',
      level: 'BEGINNER' as const,
      price: 14999,
      originalPrice: 24999,
      partner: 'Google',
      certificateType: 'Professional Certificate',
      skills: ['Data Analysis', 'Spreadsheets', 'SQL', 'Tableau', 'R Programming'],
      isPublished: true,
    },
    {
      id: 9,
      title: 'IBM Data Science Professional Certificate',
      slug: 'ibm-data-science',
      description: 'An 8-month live mentor-guided track in Python, SQL, exploratory data analysis, and applied machine learning.',
      category: 'Data Science',
      instructor: 'Alex Aklson & IBM Team',
      instructorAvatar: '/images/faculty/ravi-kumar.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.7,
      reviews: 69400,
      duration: '8 Months • Live Cohort',
      durationMonths: 8,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Sat, Sun · 4:00 PM – 6:30 PM IST',
      level: 'BEGINNER' as const,
      price: 18999,
      originalPrice: 32999,
      partner: 'IBM',
      certificateType: 'Professional Certificate',
      skills: ['Python', 'SQL', 'Data Science Methodology', 'Machine Learning', 'GitHub'],
      isPublished: true,
    },
    {
      id: 10,
      title: 'Machine Learning Specialization',
      slug: 'machine-learning-specialization',
      description: 'A 4-month self-paced recorded specialization covering supervised learning, neural networks, and recommender systems.',
      category: 'Data Science',
      instructor: 'Andrew Ng',
      instructorAvatar: '/images/faculty/priya-sharma.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.9,
      reviews: 19800,
      duration: '4 Months • Recorded',
      durationMonths: 4,
      deliveryMode: 'RECORDED' as const,
      scheduleSummary: 'Self-Paced Recorded Classes',
      level: 'INTERMEDIATE' as const,
      price: 5999,
      originalPrice: 11999,
      partner: 'DeepLearning.AI',
      certificateType: 'Specialization',
      skills: ['Machine Learning', 'Supervised Learning', 'Linear Regression', 'Neural Networks'],
      isPublished: true,
    },
    {
      id: 11,
      title: 'Applied Data Science with Python Specialization',
      slug: 'applied-data-science-python',
      description: 'A 4-month self-paced recorded course on pandas, matplotlib, NLP text mining, and information visualization.',
      category: 'Data Science',
      instructor: 'Christopher Brooks',
      instructorAvatar: '/images/faculty/ravi-kumar.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.7,
      reviews: 31200,
      duration: '4 Months • Recorded',
      durationMonths: 4,
      deliveryMode: 'RECORDED' as const,
      scheduleSummary: 'Self-Paced Recorded Classes',
      level: 'INTERMEDIATE' as const,
      price: 5999,
      originalPrice: 11999,
      partner: 'University of Michigan',
      certificateType: 'Specialization',
      skills: ['Python', 'Matplotlib', 'Pandas', 'Text Mining', 'Information Visualization'],
      isPublished: true,
    },
    {
      id: 12,
      title: 'Deep Learning Specialization',
      slug: 'deep-learning-specialization',
      description: 'A 12-month live research & engineering cohort covering deep neural nets, CNNs, sequence models, and Transformers with full auto-recorded sessions.',
      category: 'Data Science',
      instructor: 'Andrew Ng & Younes Bensouda Mourri',
      instructorAvatar: '/images/faculty/priya-sharma.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.9,
      reviews: 14200,
      duration: '12 Months • Live Cohort',
      durationMonths: 12,
      deliveryMode: 'LIVE' as const,
      scheduleSummary: 'Wed, Sat · 7:30 PM – 9:30 PM IST',
      level: 'ADVANCED' as const,
      price: 34999,
      originalPrice: 59999,
      partner: 'DeepLearning.AI',
      certificateType: 'Specialization',
      skills: ['Deep Learning', 'TensorFlow', 'CNNs', 'RNNs & LSTMs', 'Transformers'],
      isPublished: true,
    },
  ]

  for (const c of courses) {
    await prisma.course.upsert({
      where: { id: c.id },
      update: c,
      create: c,
    })
  }
  console.log('✓ Courses seeded')

  // 4b. Seed Course Batches & Class Sessions (Live Cohort + Auto-Recorded Replays & Recorded Courses)
  const dayMs = 86_400_000
  const now = Date.now()
  const seededBatchesByCourse = new Map<number, { ongoingBatchId?: number; upcomingBatchId?: number }>()

  for (const c of courses) {
    if (c.deliveryMode === 'LIVE') {
      const ongoingName = `${c.title.split(' ')[0]} Cohort A (Ongoing)`
      const upcomingName = `${c.title.split(' ')[0]} Cohort B (Upcoming)`

      let ongoingBatch = await prisma.courseBatch.findFirst({
        where: { courseId: c.id, name: ongoingName },
      })
      if (!ongoingBatch) {
        ongoingBatch = await prisma.courseBatch.create({
          data: {
            courseId: c.id,
            name: ongoingName,
            startDate: new Date(now - 35 * dayMs),
            endDate: new Date(now + (c.durationMonths * 30 - 35) * dayMs),
            scheduleSummary: c.scheduleSummary,
            capacity: 80,
            status: 'ONGOING',
            isEnrollmentOpen: true,
          },
        })
      }

      let upcomingBatch = await prisma.courseBatch.findFirst({
        where: { courseId: c.id, name: upcomingName },
      })
      if (!upcomingBatch) {
        upcomingBatch = await prisma.courseBatch.create({
          data: {
            courseId: c.id,
            name: upcomingName,
            startDate: new Date(now + 21 * dayMs),
            endDate: new Date(now + (c.durationMonths * 30 + 21) * dayMs),
            scheduleSummary: c.scheduleSummary,
            capacity: 100,
            status: 'UPCOMING',
            isEnrollmentOpen: true,
          },
        })
      }

      seededBatchesByCourse.set(c.id, {
        ongoingBatchId: ongoingBatch.id,
        upcomingBatchId: upcomingBatch.id,
      })

      const existingOngoingSessions = await prisma.classSession.count({
        where: { courseId: c.id, batchId: ongoingBatch.id },
      })
      if (existingOngoingSessions === 0) {
        const videoPool =
          c.id === 4
            ? [
                '/api/v1/uploads/stream/SpiderMan-01.mp4',
                '/api/v1/uploads/stream/SpiderMan-02.mp4',
                '/api/v1/uploads/stream/SpiderMan-03.mp4',
              ]
            : ['/videos/lecture-1.mp4', '/videos/lecture-2.mp4', '/videos/lecture-3.mp4']

        const ongoingSessions = [
          {
            courseId: c.id,
            batchId: ongoingBatch.id,
            sessionNumber: 1,
            moduleTitle: 'Month 1: Foundations & Core Architecture',
            title: `Live Class 01: Orientation, Roadmap & Core ${c.skills[0] || c.category}`,
            description: 'Recorded automatically from the opening live cohort session. Covers environment setup, year-long roadmap, and foundational architecture.',
            scheduledAt: new Date(now - 34 * dayMs),
            durationMinutes: 95,
            status: 'RECORDED' as const,
            isFreePreview: true,
            recordingUrl: videoPool[0],
            recordedAt: new Date(now - 34 * dayMs + 5_700_000),
            streamRoomRef: `live-room-${c.slug}-b${ongoingBatch.id}-s1`,
          },
          {
            courseId: c.id,
            batchId: ongoingBatch.id,
            sessionNumber: 2,
            moduleTitle: 'Month 1: Foundations & Core Architecture',
            title: `Live Class 02: Deep Dive into ${c.skills[1] || 'Core Workflows'}`,
            description: 'Live interactive walkthrough with Q&A, automatically recorded and archived for enrolled cohort learners.',
            scheduledAt: new Date(now - 27 * dayMs),
            durationMinutes: 105,
            status: 'RECORDED' as const,
            isFreePreview: true,
            recordingUrl: videoPool[1],
            recordedAt: new Date(now - 27 * dayMs + 6_300_000),
            streamRoomRef: `live-room-${c.slug}-b${ongoingBatch.id}-s2`,
          },
          {
            courseId: c.id,
            batchId: ongoingBatch.id,
            sessionNumber: 3,
            moduleTitle: 'Month 1: Foundations & Core Architecture',
            title: `Live Class 03: Practical Lab & ${c.skills[2] || 'Design Patterns'}`,
            description: 'Hands-on live coding lab building a production module together, including mentor debugging.',
            scheduledAt: new Date(now - 18 * dayMs),
            durationMinutes: 110,
            status: 'RECORDED' as const,
            isFreePreview: false,
            recordingUrl: videoPool[2],
            recordedAt: new Date(now - 18 * dayMs + 6_600_000),
            streamRoomRef: `live-room-${c.slug}-b${ongoingBatch.id}-s3`,
          },
          {
            courseId: c.id,
            batchId: ongoingBatch.id,
            sessionNumber: 4,
            moduleTitle: 'Month 2: Production Systems & Scaling',
            title: `Live Class 04: ${c.skills[3] || 'System Design'} & Real-World Patterns`,
            description: 'Auto-recorded live class covering scaling bottlenecks, testing strategies, and deployment pipelines.',
            scheduledAt: new Date(now - 7 * dayMs),
            durationMinutes: 100,
            status: 'RECORDED' as const,
            isFreePreview: false,
            recordingUrl: videoPool[0],
            recordedAt: new Date(now - 7 * dayMs + 6_000_000),
            streamRoomRef: `live-room-${c.slug}-b${ongoingBatch.id}-s4`,
          },
          {
            courseId: c.id,
            batchId: ongoingBatch.id,
            sessionNumber: 5,
            moduleTitle: 'Month 2: Production Systems & Scaling',
            title: `Live Class 05: Live Workshop — ${c.skills[4] || 'Capstone Architecture'}`,
            description: 'Upcoming interactive live session. Recording will be published automatically here after the class ends.',
            scheduledAt: new Date(now + 2 * dayMs),
            durationMinutes: 120,
            status: 'UPCOMING' as const,
            isFreePreview: false,
            recordingUrl: null,
            recordedAt: null,
            streamRoomRef: `live-room-${c.slug}-b${ongoingBatch.id}-s5`,
          },
          {
            courseId: c.id,
            batchId: ongoingBatch.id,
            sessionNumber: 6,
            moduleTitle: 'Month 3: Advanced Engineering & Reviews',
            title: 'Live Class 06: Live Code Review & Architecture Clinic',
            description: 'Scheduled live review session with senior mentors. Auto-recorded for cohort members.',
            scheduledAt: new Date(now + 5 * dayMs),
            durationMinutes: 90,
            status: 'UPCOMING' as const,
            isFreePreview: false,
            recordingUrl: null,
            recordedAt: null,
            streamRoomRef: `live-room-${c.slug}-b${ongoingBatch.id}-s6`,
          },
          {
            courseId: c.id,
            batchId: ongoingBatch.id,
            sessionNumber: 7,
            moduleTitle: 'Month 3: Advanced Engineering & Reviews',
            title: 'Live Class 07: Production Deployment & Capstone Kickoff',
            description: 'Scheduled live milestone session launching the multi-month capstone build.',
            scheduledAt: new Date(now + 9 * dayMs),
            durationMinutes: 120,
            status: 'UPCOMING' as const,
            isFreePreview: false,
            recordingUrl: null,
            recordedAt: null,
            streamRoomRef: `live-room-${c.slug}-b${ongoingBatch.id}-s7`,
          },
        ]

        await prisma.classSession.createMany({ data: ongoingSessions })
      }

      const existingUpcomingSessions = await prisma.classSession.count({
        where: { courseId: c.id, batchId: upcomingBatch.id },
      })
      if (existingUpcomingSessions === 0) {
        await prisma.classSession.createMany({
          data: [
            {
              courseId: c.id,
              batchId: upcomingBatch.id,
              sessionNumber: 1,
              moduleTitle: 'Month 1: Foundations & Core Architecture',
              title: `Live Class 01: Cohort Kickoff & ${c.skills[0] || c.category}`,
              description: 'Opening live session for Cohort B. Recording becomes available automatically right after class.',
              scheduledAt: new Date(now + 21 * dayMs),
              durationMinutes: 90,
              status: 'UPCOMING',
              isFreePreview: false,
              streamRoomRef: `live-room-${c.slug}-b${upcomingBatch.id}-s1`,
            },
            {
              courseId: c.id,
              batchId: upcomingBatch.id,
              sessionNumber: 2,
              moduleTitle: 'Month 1: Foundations & Core Architecture',
              title: `Live Class 02: Core ${c.skills[1] || 'Engineering'} Fundamentals`,
              description: 'Second live class of Cohort B.',
              scheduledAt: new Date(now + 24 * dayMs),
              durationMinutes: 90,
              status: 'UPCOMING',
              isFreePreview: false,
              streamRoomRef: `live-room-${c.slug}-b${upcomingBatch.id}-s2`,
            },
          ],
        })
      }
    } else {
      const existingRecorded = await prisma.classSession.count({
        where: { courseId: c.id, batchId: null },
      })
      if (existingRecorded === 0) {
        await prisma.classSession.createMany({
          data: [
            {
              courseId: c.id,
              batchId: null,
              sessionNumber: 1,
              moduleTitle: 'Module 1: Core Concepts',
              title: `1. Introduction & ${c.skills[0] || 'Foundations'}`,
              description: 'Recorded lecture introducing core concepts and environment setup.',
              durationMinutes: 45,
              status: 'RECORDED',
              isFreePreview: true,
              recordingUrl: '/videos/lecture-1.mp4',
              recordedAt: new Date(now - 60 * dayMs),
            },
            {
              courseId: c.id,
              batchId: null,
              sessionNumber: 2,
              moduleTitle: 'Module 1: Core Concepts',
              title: `2. Applied ${c.skills[1] || 'Workflows'} & Exercises`,
              description: 'Recorded hands-on demonstration with guided coding exercises.',
              durationMinutes: 55,
              status: 'RECORDED',
              isFreePreview: false,
              recordingUrl: '/videos/lecture-2.mp4',
              recordedAt: new Date(now - 55 * dayMs),
            },
            {
              courseId: c.id,
              batchId: null,
              sessionNumber: 3,
              moduleTitle: 'Module 2: Capstone Project',
              title: `3. End-to-End ${c.skills[2] || 'Project'} Walkthrough`,
              description: 'Full recorded project walkthrough and assessment prep.',
              durationMinutes: 65,
              status: 'RECORDED',
              isFreePreview: false,
              recordingUrl: '/videos/lecture-3.mp4',
              recordedAt: new Date(now - 50 * dayMs),
            },
          ],
        })
      }
    }
  }
  console.log('✓ Course batches & class sessions seeded')

  // 5. Seed Testimonials
  const testimonials = [
    {
      id: 1,
      quote: "CareerCatch didn't just teach me to code; it helped me build real projects and land my first SDE role in 4 months.",
      name: 'Rahul Verma',
      role: 'Software Engineer',
      company: 'Razorpay',
      avatar: 'https://picsum.photos/seed/testimonial-rahul/64/64',
      rating: 5,
      featured: true,
      isApproved: true,
    },
    {
      id: 2,
      quote: "The mentors here genuinely care. My reviewer caught issues in my code I'd never have found on my own. Worth every rupee.",
      name: 'Anjali Desai',
      role: 'Data Analyst',
      company: 'Swiggy',
      avatar: 'https://picsum.photos/seed/testimonial-anjali/64/64',
      rating: 5,
      featured: true,
      isApproved: true,
    },
    {
      id: 3,
      quote: "After two years of self-study going nowhere, CareerCatch's structured path finally got me hired.",
      name: 'Karthik Nair',
      role: 'Frontend Developer',
      company: 'CRED',
      avatar: 'https://picsum.photos/seed/testimonial-karthik/64/64',
      rating: 5,
      featured: false,
      isApproved: true,
    },
  ]

  for (const t of testimonials) {
    await prisma.testimonial.upsert({
      where: { id: t.id },
      update: t,
      create: t,
    })
  }
  console.log('✓ Testimonials seeded')

  // 6. Seed Sample Enquiries & Leads (idempotent by email)
  const sampleEnquiries = [
    {
      fullName: 'Rahul Varma',
      email: 'rahul.varma@example.com',
      phone: '9845123456',
      college: 'RVCE Bengaluru',
      currentYear: 'Final Year (B.Tech)',
      course: 'Full Stack Web Development',
      message: 'Interested in the upcoming weekend batch with placement guarantee.',
      source: 'Website Hero Form',
      status: 'NEW' as const,
      notes: 'Called once, requested call back at 6pm.',
      assignedTo: 'Meera Nair (Counselor)',
    },
    {
      fullName: 'Ananya Sen',
      email: 'ananya.sen@example.com',
      phone: '9731298765',
      college: 'VIT Vellore',
      currentYear: '3rd Year (B.Tech)',
      course: 'Data Science & Machine Learning',
      message: 'Looking for syllabus details and upcoming batch schedule.',
      source: 'Floating CTA',
      status: 'CONTACTED' as const,
      notes: 'Counselor demo scheduled for Friday.',
      assignedTo: 'Arun Prakash',
    },
    {
      fullName: 'Vikramaditya Joshi',
      email: 'vikram.joshi@example.com',
      phone: '9820451122',
      college: 'NIT Surathkal',
      currentYear: '2025 Graduate',
      course: 'Cloud & DevOps Engineering',
      message: 'Want to compare AWS vs Kubernetes track pricing and EMI options.',
      source: 'Course Detail Page',
      status: 'INTERESTED' as const,
      notes: 'Shared scholarship discount voucher; high intent.',
      assignedTo: 'Meera Nair (Counselor)',
      followUpDate: new Date(Date.now() + 86400000 * 2),
    },
    {
      fullName: 'Neha Kulkarni',
      email: 'neha.kulkarni@example.com',
      phone: '9911223344',
      college: 'COEP Pune',
      currentYear: 'Final Year (MCA)',
      course: 'UI/UX Product Design',
      message: 'Need portfolio review details and live Figma project list.',
      source: 'Navbar Brochure Download',
      status: 'FOLLOW_UP' as const,
      notes: 'Follow up after semester exams next week.',
      assignedTo: 'Arun Prakash',
      followUpDate: new Date(Date.now() + 86400000 * 4),
    },
    {
      fullName: 'Siddharth Menon',
      email: 'siddharth.menon@example.com',
      phone: '9840112233',
      college: 'Anna University',
      currentYear: 'Working Professional',
      course: 'React & Node.js Advanced',
      message: 'Looking to transition from QA to Full Stack Engineering.',
      source: 'LinkedIn Campaign',
      status: 'ENROLLED' as const,
      notes: 'Converted to CONFIRMED enrollment.',
      assignedTo: 'Meera Nair (Counselor)',
    },
    {
      fullName: 'Pooja Deshmukh',
      email: 'pooja.deshmukh@example.com',
      phone: '9765432109',
      college: 'MIT Manipal',
      currentYear: '2nd Year (B.Tech)',
      course: 'Python for Everybody',
      message: 'Checking if weekend timings clash with college labs.',
      source: 'Website Footer Form',
      status: 'NOT_INTERESTED' as const,
      notes: 'Decided to wait until summer break.',
      assignedTo: 'Arun Prakash',
    },
  ]

  for (const enq of sampleEnquiries) {
    const exists = await prisma.enquiry.findFirst({ where: { email: enq.email } })
    if (!exists) {
      await prisma.enquiry.create({ data: enq })
    }
  }
  console.log('✓ Sample enquiries seeded')

  // 7. Seed Sample Students, Profiles, Enrollments & Event Registrations
  const studentPasswordHash = await bcrypt.hash('Student@2026', 10)
  const sampleStudents = [
    {
      name: 'Demo Student',
      email: 'student@careercatch.in',
      avatar: '/images/avatars/boy.png',
      phone: '+91 98000 00001',
      college: 'IIT Madras',
      education: "Bachelor's degree (e.g., BA, AB, BS)",
      graduationYear: 2026,
      currentRole: 'Full Stack Developer',
      learningGoal: 'Complete the 12-month live full stack cohort and ship production systems',
      desiredRoles: ['Full Stack Developer', 'Backend Developer'],
      interestedCourse: 'Full Stack Web Development',
      bio: 'Enrolled learner attending live classes and reviewing auto-recorded sessions.',
      skills: ['React & Next.js', 'Node.js & Express', 'TypeScript', 'PostgreSQL'],
    },
    {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@careercatch.in',
      avatar: '/images/avatars/boy.png',
      phone: '+91 98450 11223',
      college: 'RV College of Engineering',
      education: "Bachelor's degree (e.g., BA, AB, BS)",
      graduationYear: 2026,
      currentRole: 'Full Stack Developer',
      learningGoal: 'Land an SDE-1 role at a product startup',
      desiredRoles: ['Full Stack Developer', 'Backend Developer'],
      interestedCourse: 'Full Stack Web Development',
      bio: 'Final-year CS undergrad building scalable React + Node.js web apps.',
      skills: ['React & Next.js', 'Node.js & Express', 'TypeScript', 'SQL & PostgreSQL'],
    },
    {
      name: 'Diya Nair',
      email: 'diya.nair@careercatch.in',
      avatar: '/images/avatars/girl.png',
      phone: '+91 97401 44556',
      college: 'NIT Surathkal',
      education: "Master's degree (e.g., MA, MS, MEng, MEd, MSW, MBA)",
      graduationYear: 2025,
      currentRole: 'Data Scientist',
      learningGoal: 'Transition into applied ML & LLM engineering',
      desiredRoles: ['Data Scientist', 'Machine Learning Engineer'],
      interestedCourse: 'Data Science & Machine Learning',
      bio: 'Data analytics enthusiast focused on predictive modeling and NLP.',
      skills: ['Python Programming', 'Machine Learning & AI', 'SQL & PostgreSQL', 'Data Analysis & Tableau'],
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan.kulkarni@careercatch.in',
      avatar: '/images/avatars/man.png',
      phone: '+91 98203 77889',
      college: 'VIT Vellore',
      education: "Bachelor's degree (e.g., BA, AB, BS)",
      graduationYear: 2024,
      currentRole: 'DevOps Engineer',
      learningGoal: 'Master Kubernetes and multi-region AWS architectures',
      desiredRoles: ['Cloud Engineer', 'DevOps Engineer'],
      interestedCourse: 'Cloud & DevOps Engineering',
      bio: 'Platform engineer automating CI/CD pipelines and containerized workloads.',
      skills: ['AWS Cloud (EC2, S3, Lambda)', 'Docker & Containers', 'Kubernetes & CI/CD', 'Git & Version Control'],
    },
    {
      name: 'Sneha Reddy',
      email: 'sneha.reddy@careercatch.in',
      avatar: '/images/avatars/girl(1).png',
      phone: '+91 99001 33445',
      college: 'IIIT Hyderabad',
      education: "Bachelor's degree (e.g., BA, AB, BS)",
      graduationYear: 2026,
      currentRole: 'UI/UX Designer',
      learningGoal: 'Build a standout SaaS design systems portfolio',
      desiredRoles: ['UI/UX Designer', 'Frontend Developer'],
      interestedCourse: 'UI/UX Product Design',
      bio: 'Product designer crafting accessible design systems and interactive prototypes.',
      skills: ['Figma & UI/UX Design', 'React & Next.js', 'TypeScript'],
    },
    {
      name: 'Kabir Verma',
      email: 'kabir.verma@careercatch.in',
      avatar: '/images/avatars/boy(1).png',
      phone: '+91 98112 66778',
      college: 'DTU Delhi',
      education: "Bachelor's degree (e.g., BA, AB, BS)",
      graduationYear: 2025,
      currentRole: 'Fresher',
      learningGoal: 'Crack full-stack product interviews',
      desiredRoles: ['Full Stack Developer', 'Frontend Developer'],
      interestedCourse: 'React & Node.js Advanced',
      bio: 'Computer engineering graduate passionate about real-time web systems.',
      skills: ['React & Next.js', 'Node.js & Express', 'System Design & Architecture'],
    },
    {
      name: 'Meera Krishnan',
      email: 'meera.krishnan@careercatch.in',
      avatar: '/images/avatars/girl(2).png',
      phone: '+91 98409 55443',
      college: 'PSG College of Technology',
      education: "Master's degree (e.g., MA, MS, MEng, MEd, MSW, MBA)",
      graduationYear: 2025,
      currentRole: 'Data Analyst',
      learningGoal: 'Upskill into deep learning and computer vision',
      desiredRoles: ['Data Analyst', 'Machine Learning Engineer'],
      interestedCourse: 'Deep Learning Specialization',
      bio: 'BI analyst automating reporting workflows with Python and SQL.',
      skills: ['Python Programming', 'Data Analysis & Tableau', 'Deep Learning & Neural Networks'],
    },
  ]

  const seededStudentProfiles: Array<{ id: string; email: string; name: string; phone: string }> = []

  for (const s of sampleStudents) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {
        name: s.name,
        avatar: s.avatar,
      },
      create: {
        name: s.name,
        email: s.email,
        passwordHash: studentPasswordHash,
        role: Role.STUDENT,
        avatar: s.avatar,
      },
    })

    const profile = await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: {
        phone: s.phone,
        college: s.college,
        education: s.education,
        graduationYear: s.graduationYear,
        currentRole: s.currentRole,
        learningGoal: s.learningGoal,
        desiredRoles: s.desiredRoles,
        interestedCourse: s.interestedCourse,
        bio: s.bio,
        skills: s.skills,
        onboardingCompleted: true,
      },
      create: {
        userId: user.id,
        phone: s.phone,
        college: s.college,
        education: s.education,
        graduationYear: s.graduationYear,
        currentRole: s.currentRole,
        learningGoal: s.learningGoal,
        desiredRoles: s.desiredRoles,
        interestedCourse: s.interestedCourse,
        bio: s.bio,
        skills: s.skills,
        onboardingCompleted: true,
      },
    })

    seededStudentProfiles.push({ id: profile.id, email: s.email, name: s.name, phone: s.phone })
  }
  console.log('✓ Sample students & profiles seeded')

  // 8. Seed Sample Enrollments (linked to Cohort Batches for LIVE courses)
  const sampleEnrollments = [
    { email: 'student@careercatch.in', studentName: 'Demo Student', phone: '+91 98000 00001', courseId: 1, batchId: seededBatchesByCourse.get(1)?.ongoingBatchId ?? null, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_DEMO1', amount: 24999 },
    { email: 'student@careercatch.in', studentName: 'Demo Student', phone: '+91 98000 00001', courseId: 7, batchId: null, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_DEMO2', amount: 3499 },
    { email: 'aarav.sharma@careercatch.in', studentName: 'Aarav Sharma', phone: '+91 98450 11223', courseId: 1, batchId: seededBatchesByCourse.get(1)?.ongoingBatchId ?? null, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1001', amount: 24999 },
    { email: 'aarav.sharma@careercatch.in', studentName: 'Aarav Sharma', phone: '+91 98450 11223', courseId: 5, batchId: seededBatchesByCourse.get(5)?.upcomingBatchId ?? null, status: 'PENDING' as const, paymentId: 'pay_CC2026_1002', amount: 27999 },
    { email: 'diya.nair@careercatch.in', studentName: 'Diya Nair', phone: '+91 97401 44556', courseId: 2, batchId: seededBatchesByCourse.get(2)?.ongoingBatchId ?? null, status: 'COMPLETED' as const, paymentId: 'pay_CC2026_1003', amount: 29999 },
    { email: 'diya.nair@careercatch.in', studentName: 'Diya Nair', phone: '+91 97401 44556', courseId: 10, batchId: null, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1004', amount: 5999 },
    { email: 'rohan.kulkarni@careercatch.in', studentName: 'Rohan Kulkarni', phone: '+91 98203 77889', courseId: 4, batchId: seededBatchesByCourse.get(4)?.ongoingBatchId ?? null, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1005', amount: 22999 },
    { email: 'rohan.kulkarni@careercatch.in', studentName: 'Rohan Kulkarni', phone: '+91 98203 77889', courseId: 6, batchId: seededBatchesByCourse.get(6)?.ongoingBatchId ?? null, status: 'COMPLETED' as const, paymentId: 'pay_CC2026_1006', amount: 19999 },
    { email: 'sneha.reddy@careercatch.in', studentName: 'Sneha Reddy', phone: '+91 99001 33445', courseId: 3, batchId: seededBatchesByCourse.get(3)?.ongoingBatchId ?? null, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1007', amount: 16999 },
    { email: 'kabir.verma@careercatch.in', studentName: 'Kabir Verma', phone: '+91 98112 66778', courseId: 5, batchId: seededBatchesByCourse.get(5)?.ongoingBatchId ?? null, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1008', amount: 27999 },
    { email: 'meera.krishnan@careercatch.in', studentName: 'Meera Krishnan', phone: '+91 98409 55443', courseId: 12, batchId: seededBatchesByCourse.get(12)?.ongoingBatchId ?? null, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1009', amount: 34999 },
  ]

  for (const enr of sampleEnrollments) {
    const exists = await prisma.enrollment.findFirst({
      where: { email: enr.email, courseId: enr.courseId },
    })
    if (!exists) {
      await prisma.enrollment.create({ data: enr })
    } else if (!exists.batchId && enr.batchId) {
      await prisma.enrollment.update({
        where: { id: exists.id },
        data: { batchId: enr.batchId },
      })
    }
  }
  console.log('✓ Sample enrollments seeded')

  // 9. Seed Event Registrations
  for (const sp of seededStudentProfiles.slice(0, 4)) {
    await prisma.eventRegistration.upsert({
      where: { eventId_studentId: { eventId: 'evt_1', studentId: sp.id } },
      update: {},
      create: { eventId: 'evt_1', studentId: sp.id, status: 'CONFIRMED' },
    })
  }
  for (const sp of seededStudentProfiles.slice(2, 6)) {
    await prisma.eventRegistration.upsert({
      where: { eventId_studentId: { eventId: 'evt_2', studentId: sp.id } },
      update: {},
      create: { eventId: 'evt_2', studentId: sp.id, status: 'CONFIRMED' },
    })
  }
  console.log('✓ Sample event registrations seeded')

  // 10. Seed Sample Course Demo Requests
  const sampleDemos = [
    {
      fullName: 'Ishaan Gupta',
      email: 'ishaan.gupta@example.com',
      phone: '+91 98765 10203',
      college: 'SRM Institute of Science & Technology',
      courseInterest: 'Full Stack Web Development',
      preferredDate: new Date(Date.now() + 86400000 * 1),
      preferredTime: '6:00 PM IST',
      message: 'Would like to see a live project walkthrough before enrolling.',
      status: 'PENDING' as const,
      notes: 'Awaiting counselor confirmation.',
      assignedTo: 'Meera Nair',
    },
    {
      fullName: 'Tanvi Deshpande',
      email: 'tanvi.deshpande@example.com',
      phone: '+91 97641 88221',
      college: 'Pune Institute of Computer Technology',
      courseInterest: 'Data Science & Machine Learning',
      preferredDate: new Date(Date.now() + 86400000 * 2),
      preferredTime: '7:30 PM IST',
      message: 'Interested in the capstone ML projects and mentor code reviews.',
      status: 'SCHEDULED' as const,
      notes: 'Zoom link sent to student email.',
      assignedTo: 'Priya Sharma',
    },
    {
      fullName: 'Arjun Malhotra',
      email: 'arjun.malhotra@example.com',
      phone: '+91 98109 33441',
      college: 'Manipal University Jaipur',
      courseInterest: 'Cloud & DevOps Engineering',
      preferredDate: new Date(Date.now() - 86400000 * 2),
      preferredTime: '5:00 PM IST',
      message: 'Evaluating Kubernetes and AWS labs.',
      status: 'COMPLETED' as const,
      notes: 'Attended full demo; requested payment link for weekend cohort.',
      assignedTo: 'Sneha Patel',
    },
    {
      fullName: 'Kavya Subramanian',
      email: 'kavya.subramanian@example.com',
      phone: '+91 94440 77881',
      college: 'SSN College of Engineering',
      courseInterest: 'UI/UX Product Design',
      preferredDate: new Date(Date.now() + 86400000 * 3),
      preferredTime: '4:00 PM IST',
      message: 'Want to review Figma curriculum and placement support.',
      status: 'SCHEDULED' as const,
      notes: 'Calendar invite accepted.',
      assignedTo: 'Arjun Mehta',
    },
    {
      fullName: 'Nikhil Bansal',
      email: 'nikhil.bansal@example.com',
      phone: '+91 99100 22994',
      college: 'Thapar Institute',
      courseInterest: 'React & Node.js Advanced',
      preferredDate: new Date(Date.now() - 86400000 * 4),
      preferredTime: '8:00 PM IST',
      message: 'Interested in microservices architecture module.',
      status: 'NO_SHOW' as const,
      notes: 'Did not join Zoom call; sent reschedule message on WhatsApp.',
      assignedTo: 'Meera Nair',
    },
    {
      fullName: 'Riya Chatterjee',
      email: 'riya.chatterjee@example.com',
      phone: '+91 98301 55667',
      college: 'Jadavpur University',
      courseInterest: 'Deep Learning Specialization',
      preferredDate: new Date(Date.now() - 86400000 * 1),
      preferredTime: '6:30 PM IST',
      message: 'Looking for PyTorch & Transformers hands-on coverage.',
      status: 'CANCELLED' as const,
      notes: 'Student asked to reschedule next month due to university exams.',
      assignedTo: 'Priya Sharma',
    },
  ]

  for (const demo of sampleDemos) {
    const exists = await prisma.demoRequest.findFirst({ where: { email: demo.email } })
    if (!exists) {
      await prisma.demoRequest.create({ data: demo })
    }
  }
  console.log('✓ Sample demo requests seeded')

  // 11. Seed Sample Audit Logs (when audit ledger is sparse)
  const auditCount = await prisma.auditLog.count()
  if (auditCount < 5) {
    await prisma.auditLog.createMany({
      data: [
        {
          action: 'PUBLISH_COURSE',
          entity: 'Course',
          entityId: '1',
          actorId: 'admin_root_1',
          actorEmail: 'admin@careercatch.in',
          details: { title: 'Full Stack Web Development', isPublished: true },
          ipAddress: '127.0.0.1',
        },
        {
          action: 'ADMIN_ENROLL_STUDENT',
          entity: 'Enrollment',
          entityId: '1',
          actorId: 'admin_root_1',
          actorEmail: 'admin@careercatch.in',
          details: { studentEmail: 'aarav.sharma@careercatch.in', courseId: 1, amount: 4999 },
          ipAddress: '127.0.0.1',
        },
        {
          action: 'UPDATE_DEMO_STATUS',
          entity: 'DemoRequest',
          entityId: '2',
          actorId: 'admin_root_1',
          actorEmail: 'admin@careercatch.in',
          details: { status: 'SCHEDULED', assignedTo: 'Priya Sharma' },
          ipAddress: '127.0.0.1',
        },
        {
          action: 'UPDATE_ENQUIRY_STATUS',
          entity: 'Enquiry',
          entityId: '3',
          actorId: 'admin_root_1',
          actorEmail: 'admin@careercatch.in',
          details: { status: 'INTERESTED', assignedTo: 'Meera Nair (Counselor)' },
          ipAddress: '127.0.0.1',
        },
        {
          action: 'UPDATE_ENROLLMENT_STATUS',
          entity: 'Enrollment',
          entityId: '3',
          actorId: 'admin_root_1',
          actorEmail: 'admin@careercatch.in',
          details: { studentEmail: 'diya.nair@careercatch.in', status: 'COMPLETED' },
          ipAddress: '127.0.0.1',
        },
      ],
    })
    console.log('✓ Sample audit logs seeded')
  }

  // 14. Seed CareerCatch Store Categories & Products (Books, Study Material & Merch ONLY — no courses/videos)
  const storeCategories = [
    {
      name: 'Technical Books',
      slug: 'technical-books',
      description: 'Hardcover & paperback engineering handbooks, architecture books, and core CS references.',
      imageUrl: '/images/store/system-design-book-set.jpg',
      sortOrder: 1,
      isActive: true,
    },
    {
      name: 'Question Banks',
      slug: 'question-banks',
      description: 'Chapter-wise coding interview question banks, solved problem sets, and practice workbooks.',
      imageUrl: '/images/store/interview-question-bank.jpg',
      sortOrder: 2,
      isActive: true,
    },
    {
      name: 'Data Science & AI',
      slug: 'data-science-ai',
      description: 'Printed & PDF handbooks for Python analytics, applied ML, statistics, and LLM reference.',
      imageUrl: '/images/store/ai-ml-handbook.jpg',
      sortOrder: 3,
      isActive: true,
    },
    {
      name: 'Cloud & DevOps',
      slug: 'cloud-devops',
      description: 'Pocket guides, AWS/Kubernetes study books, and Linux command handbooks.',
      imageUrl: '/images/store/cloud-devops-guide.jpg',
      sortOrder: 4,
      isActive: true,
    },
    {
      name: 'Revision Materials',
      slug: 'revision-materials',
      description: 'Printed flashcard decks, laminated desk posters, dot-grid notebooks, and formula sheets.',
      imageUrl: '/images/store/dsa-flashcards.jpg',
      sortOrder: 5,
      isActive: true,
    },
    {
      name: 'Merchandise',
      slug: 'merchandise',
      description: 'Official CareerCatch developer hoodies, tees, and minimalist study desk apparel.',
      imageUrl: '/images/store/developer-hoodie.jpg',
      sortOrder: 6,
      isActive: true,
    },
  ]

  const categoryIdBySlug = new Map<string, number>()
  for (const cat of storeCategories) {
    const saved = await prisma.storeCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    })
    categoryIdBySlug.set(saved.slug, saved.id)
  }
  console.log('✓ Store categories seeded')

  // Replace previous non-book placeholder slugs cleanly if present (leaves existing orders intact via SetNull)
  await prisma.storeProduct.deleteMany({
    where: {
      slug: {
        in: [
          'fullstack-nextjs-express-starter-kit',
          'rest-graphql-api-testing-playbook',
          'applied-ml-llm-notebook-pack',
          'sql-data-analytics-poster-set',
          'aws-kubernetes-runbook-bundle',
          'tech-career-portfolio-workbook',
        ],
      },
    },
  })

  // Deactivate old superseded categories if empty so only clean bookstore categories show
  await prisma.storeCategory.updateMany({
    where: {
      slug: {
        in: [
          'programming-development',
          'professional-learning',
          'other-educational',
        ],
      },
    },
    data: { isActive: false },
  })

  const storeProducts = [
    {
      title: 'Modern System Design Handbook | Hardcover Set of 2 Books (2026 Edition)',
      slug: 'modern-system-design-handbook',
      shortDescription: 'Two-volume printed handbook covering APIs, caching, sharding, queues, and distributed systems.',
      description: 'A two-volume hardcover engineering handbook written by CareerCatch principal mentors. Covers load balancing, database sharding, Redis caching patterns, Kafka event pipelines, rate limiting, and 12 real-world system design case studies. Strictly printed reading material — no videos or courses.',
      categorySlug: 'technical-books',
      sku: 'CC-TB-001',
      productType: 'PHYSICAL' as const,
      price: 1299,
      compareAtPrice: 1899,
      stockQuantity: 35,
      thumbnailUrl: '/images/store/system-design-book-set.jpg',
      images: ['/images/store/system-design-book-set.jpg', '/images/store/interview-question-bank.jpg'],
      highlights: [
        'Set of 2 hardcover volumes (420+ total pages)',
        '12 annotated distributed architecture case studies',
        'Crisp diagrams for caching, queues & replication',
        'Matte anti-glare paper built for desk study',
      ],
      authorOrBrand: 'CareerCatch Press',
      isPublished: true,
      isFeatured: true,
    },
    {
      title: 'Cracking TypeScript & React Architecture | Paperback + eBook Edition',
      slug: 'cracking-typescript-react-architecture',
      shortDescription: 'Focused field book on React 19 patterns, Next.js App Router, and strict TypeScript.',
      description: 'Go beyond quick blog posts with a structured reading book covering scalable React component architecture, hooks, state management, performance profiling, and strict TypeScript generics used in production teams.',
      categorySlug: 'technical-books',
      sku: 'CC-TB-002',
      productType: 'DIGITAL' as const,
      price: 499,
      compareAtPrice: 799,
      stockQuantity: 200,
      thumbnailUrl: '/images/store/interview-question-bank.jpg',
      images: ['/images/store/interview-question-bank.jpg'],
      highlights: [
        'Full PDF + EPUB digital reading book',
        '60+ annotated TypeScript & React examples',
        'Testing, accessibility & code-review chapters',
      ],
      authorOrBrand: 'Ravi Kumar',
      isPublished: true,
      isFeatured: false,
    },
    {
      title: 'Software Engineering Interview Question Bank | Combo Set of 3 Books (DSA, JS & SQL)',
      slug: 'software-interview-question-bank-set-3',
      shortDescription: 'Solved topic-wise question bank covering DSA, JavaScript/React, and SQL/Backend.',
      description: 'A complete 3-book paperback combo for placement and SDE interview prep. Includes 500+ solved questions with step-by-step explanations, time/space complexity breakdowns, and chapter-wise practice checklists. Books only — no video lectures.',
      categorySlug: 'question-banks',
      sku: 'CC-QB-001',
      productType: 'PHYSICAL' as const,
      price: 999,
      compareAtPrice: 1499,
      stockQuantity: 42,
      thumbnailUrl: '/images/store/interview-question-bank.jpg',
      images: ['/images/store/interview-question-bank.jpg', '/images/store/dsa-flashcards.jpg'],
      highlights: [
        'Set of 3 paperbacks: DSA, JavaScript & SQL',
        '500+ solved topic-wise interview questions',
        'Includes complexity tables & quick answer keys',
        'Ideal for college placements & SDE-1/2 prep',
      ],
      authorOrBrand: 'CareerCatch Press',
      isPublished: true,
      isFeatured: true,
    },
    {
      title: 'SQL & Database Internals Solved Question Bank | Digital PDF Edition',
      slug: 'sql-database-question-bank-pdf',
      shortDescription: '220+ SQL queries, indexing puzzles, transactions, and normalization problems with answers.',
      description: 'Structured digital workbook designed for practicing real-world SQL joins, window functions, CTEs, query execution plans, and PostgreSQL indexing questions before backend or data interviews.',
      categorySlug: 'question-banks',
      sku: 'CC-QB-002',
      productType: 'DIGITAL' as const,
      price: 399,
      compareAtPrice: 649,
      stockQuantity: 150,
      thumbnailUrl: '/images/store/system-design-book-set.jpg',
      images: ['/images/store/system-design-book-set.jpg'],
      highlights: [
        '220+ solved SQL & database questions',
        'Covers joins, CTEs, window functions & ACID',
        'Clean printable A4 PDF layout',
      ],
      authorOrBrand: 'CareerCatch Engineering',
      isPublished: true,
      isFeatured: false,
    },
    {
      title: 'Applied Machine Learning & AI Handbook + Practice Workbook | Set of 2 Books',
      slug: 'applied-ml-ai-handbook-workbook',
      shortDescription: 'Printed ML theory & math handbook paired with a spiral-bound exercises workbook.',
      description: 'A tactile 2-book set covering Python data preprocessing, classical machine learning, neural networks, embeddings, RAG architectures, and practical model evaluation worksheets. Strictly printed book & workbook set.',
      categorySlug: 'data-science-ai',
      sku: 'CC-DS-001',
      productType: 'PHYSICAL' as const,
      price: 1149,
      compareAtPrice: 1699,
      stockQuantity: 29,
      thumbnailUrl: '/images/store/ai-ml-handbook.jpg',
      images: ['/images/store/ai-ml-handbook.jpg', '/images/store/study-notebook-set.jpg'],
      highlights: [
        'Set of 2: Core Handbook + Spiral Workbook',
        'Step-by-step math & intuition explanations',
        'Includes LLM & RAG architecture reference pages',
      ],
      authorOrBrand: 'Priya Sharma',
      isPublished: true,
      isFeatured: true,
    },
    {
      title: 'Statistics & Python Pandas Pocket Reference Book | Paperback Edition',
      slug: 'statistics-python-pandas-reference-book',
      shortDescription: 'Concise desk reference for probability, hypothesis testing, NumPy & Pandas.',
      description: 'Keep essential data science formulas, distributions, A/B testing checklists, and Pandas syntax right beside your keyboard in a compact, lay-flat paperback reference.',
      categorySlug: 'data-science-ai',
      sku: 'CC-DS-002',
      productType: 'PHYSICAL' as const,
      price: 549,
      compareAtPrice: 799,
      stockQuantity: 4,
      thumbnailUrl: '/images/store/study-notebook-set.jpg',
      images: ['/images/store/study-notebook-set.jpg'],
      highlights: [
        'Compact 210-page desk reference format',
        'Probability, hypothesis testing & regression sheets',
        'Quick lookup index for NumPy & Pandas methods',
      ],
      authorOrBrand: 'CareerCatch Studio',
      isPublished: true,
      isFeatured: false,
    },
    {
      title: 'Cloud & AWS + Docker & Kubernetes Handbook Combo | Set of 2 Books',
      slug: 'cloud-aws-docker-k8s-handbook-set',
      shortDescription: 'Two practical print handbooks for AWS architecture, Docker builds, and Kubernetes ops.',
      description: 'Designed for engineers who prefer reading structured documentation in print. Volume 1 covers AWS IAM, VPC, EC2, ECS, S3, and RDS. Volume 2 walks through multi-stage Dockerfiles, Kubernetes pods, services, ingress, and Helm.',
      categorySlug: 'cloud-devops',
      sku: 'CC-CD-001',
      productType: 'PHYSICAL' as const,
      price: 1099,
      compareAtPrice: 1599,
      stockQuantity: 24,
      thumbnailUrl: '/images/store/cloud-devops-guide.jpg',
      images: ['/images/store/cloud-devops-guide.jpg'],
      highlights: [
        'Set of 2 printed DevOps handbooks',
        'VPC, IAM, ECS/EKS & networking diagrams',
        'Production incident & rollback checklists',
      ],
      authorOrBrand: 'Sneha Patel',
      isPublished: true,
      isFeatured: true,
    },
    {
      title: 'CI/CD & Docker Command Pocket Guide | Digital PDF Edition',
      slug: 'cicd-pipeline-docker-field-guide',
      shortDescription: 'Printable command & workflow guide for Docker, Compose, and GitHub Actions.',
      description: 'A tight, printable pocket guide covering everyday Docker commands, multi-stage image shrinking, Compose debugging, and CI/CD YAML patterns.',
      categorySlug: 'cloud-devops',
      sku: 'CC-CD-002',
      productType: 'DIGITAL' as const,
      price: 349,
      compareAtPrice: 599,
      stockQuantity: 110,
      thumbnailUrl: '/images/store/cloud-devops-guide.jpg',
      images: ['/images/store/cloud-devops-guide.jpg'],
      highlights: [
        '60+ verified CLI & YAML quick-reference cards',
        'Multi-stage Dockerfile templates',
        'Printable booklet PDF layout',
      ],
      authorOrBrand: 'Arjun Mehta',
      isPublished: true,
      isFeatured: false,
    },
    {
      title: 'DSA Patterns Flashcard Deck (120 Cards) | Printed Revision Box',
      slug: 'dsa-patterns-flashcard-deck',
      shortDescription: 'Boxed deck of 120 double-sided revision cards covering 15 core coding patterns.',
      description: 'Durable matte-finish study cards built for fast spaced repetition. Covers sliding window, two pointers, binary search, trees, graphs, backtracking, heaps, and dynamic programming with complexity notes on the reverse.',
      categorySlug: 'revision-materials',
      sku: 'CC-RM-001',
      productType: 'PHYSICAL' as const,
      price: 699,
      compareAtPrice: 999,
      stockQuantity: 28,
      thumbnailUrl: '/images/store/dsa-flashcards.jpg',
      images: ['/images/store/dsa-flashcards.jpg', '/images/store/study-notebook-set.jpg'],
      highlights: [
        '120 thick matte-laminated study cards',
        'Grouped into 15 high-yield DSA patterns',
        'Compact rigid travel box for daily revision',
      ],
      authorOrBrand: 'CareerCatch Press',
      isPublished: true,
      isFeatured: true,
    },
    {
      title: 'Engineering Dot-Grid Notebook + Laminated Cheat Sheet Poster Bundle',
      slug: 'engineering-notebook-cheat-sheet-bundle',
      shortDescription: 'Hardcover A5 dot-grid study notebook, matte black pen & rolled SQL/Git desk poster.',
      description: 'A crisp study desk bundle for sketching system diagrams, tracking daily coding practice, and keeping essential Git, SQL, and Big-O complexity references pinned above your workspace.',
      categorySlug: 'revision-materials',
      sku: 'CC-RM-002',
      productType: 'PHYSICAL' as const,
      price: 599,
      compareAtPrice: 899,
      stockQuantity: 38,
      thumbnailUrl: '/images/store/study-notebook-set.jpg',
      images: ['/images/store/study-notebook-set.jpg'],
      highlights: [
        '192-page lay-flat A5 dot-grid hardcover notebook',
        'Matte black gel pen included',
        'Protective tube with laminated desk poster',
      ],
      authorOrBrand: 'CareerCatch Studio',
      isPublished: true,
      isFeatured: false,
    },
    {
      title: 'Build. Ship. Grow. — Heavyweight Developer Hoodie (Matte Black)',
      slug: 'build-ship-grow-developer-hoodie',
      shortDescription: '360 GSM brushed cotton fleece pullover hoodie with crisp CareerCatch chest print.',
      description: 'Designed for late-night coding sessions and campus study days. Tailored relaxed fit in breathable matte black cotton fleece with durable minimal front typography.',
      categorySlug: 'merchandise',
      sku: 'CC-MR-001',
      productType: 'PHYSICAL' as const,
      price: 1299,
      compareAtPrice: 1899,
      stockQuantity: 22,
      thumbnailUrl: '/images/store/developer-hoodie.jpg',
      images: ['/images/store/developer-hoodie.jpg'],
      highlights: [
        '360 GSM heavyweight combed cotton fleece',
        'Minimal front chest print — fade resistant',
        'Unisex relaxed fit (S / M / L / XL noted at checkout)',
      ],
      authorOrBrand: 'CareerCatch Apparel',
      isPublished: true,
      isFeatured: true,
    },
    {
      title: 'Code. Craft. Ship. — Cotton Developer T-Shirt (Navy Blue)',
      slug: 'code-craft-ship-developer-tshirt',
      shortDescription: 'Soft 220 GSM bio-washed crew-neck cotton tee in classic navy blue.',
      description: 'Everyday comfortable navy cotton t-shirt with clean minimalist developer typography. Pre-shrunk and breathable for study marathons and hackathons.',
      categorySlug: 'merchandise',
      sku: 'CC-MR-002',
      productType: 'PHYSICAL' as const,
      price: 599,
      compareAtPrice: 999,
      stockQuantity: 45,
      thumbnailUrl: '/images/store/developer-tshirt.jpg',
      images: ['/images/store/developer-tshirt.jpg'],
      highlights: [
        '100% bio-washed 220 GSM cotton',
        'Pre-shrunk ribbed crew collar',
        'Add preferred size in order notes at checkout',
      ],
      authorOrBrand: 'CareerCatch Apparel',
      isPublished: true,
      isFeatured: false,
    },
  ]

  for (const prod of storeProducts) {
    const categoryId = categoryIdBySlug.get(prod.categorySlug)
    if (!categoryId) continue
    const data = {
      title: prod.title,
      slug: prod.slug,
      shortDescription: prod.shortDescription,
      description: prod.description,
      sku: prod.sku,
      productType: prod.productType,
      price: prod.price,
      compareAtPrice: prod.compareAtPrice,
      stockQuantity: prod.stockQuantity,
      thumbnailUrl: prod.thumbnailUrl,
      images: prod.images,
      highlights: prod.highlights,
      authorOrBrand: prod.authorOrBrand,
      isPublished: prod.isPublished,
      isFeatured: prod.isFeatured,
      categoryId,
    }
    await prisma.storeProduct.upsert({
      where: { slug: prod.slug },
      update: data,
      create: data,
    })
  }
  console.log('✓ Store products seeded (books, study material & merchandise)')

  console.log('🎉 Seeding completed!')
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
