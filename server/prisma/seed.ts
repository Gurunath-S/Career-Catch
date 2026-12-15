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

  // 4. Seed Courses
  const courses = [
    {
      id: 1,
      title: 'Full Stack Web Development',
      slug: 'full-stack-web-development',
      category: 'Full Stack',
      instructor: 'Ravi Kumar',
      instructorAvatar: '/images/faculty/ravi-kumar.jpg',
      thumbnail: '/images/courses/fullstack-web.jpg',
      rating: 4.8,
      reviews: 312,
      duration: '48 Hours',
      level: 'BEGINNER' as const,
      price: 4999,
      originalPrice: 9999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['React', 'Node.js', 'PostgreSQL', 'Next.js', 'REST APIs'],
      isPublished: true,
    },
    {
      id: 2,
      title: 'Data Science & Machine Learning',
      slug: 'data-science-machine-learning',
      category: 'Data Science',
      instructor: 'Priya Sharma',
      instructorAvatar: '/images/faculty/priya-sharma.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.9,
      reviews: 278,
      duration: '52 Hours',
      level: 'INTERMEDIATE' as const,
      price: 5999,
      originalPrice: 11999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['Python', 'Machine Learning', 'Pandas', 'Scikit-Learn', 'Deep Learning'],
      isPublished: true,
    },
    {
      id: 3,
      title: 'UI/UX Design Masterclass',
      slug: 'uiux-design-masterclass',
      category: 'UI/UX Design',
      instructor: 'Arjun Mehta',
      instructorAvatar: '/images/faculty/arjun-mehta.jpg',
      thumbnail: '/images/courses/uiux-design.jpg',
      rating: 4.7,
      reviews: 196,
      duration: '36 Hours',
      level: 'BEGINNER' as const,
      price: 3999,
      originalPrice: 7999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['Figma', 'Design Systems', 'Wireframing', 'User Research', 'Prototyping'],
      isPublished: true,
    },
    {
      id: 4,
      title: 'Cloud Computing with AWS',
      slug: 'cloud-computing-aws',
      category: 'Cloud Computing',
      instructor: 'Sneha Patel',
      instructorAvatar: '/images/faculty/sneha-patel.jpg',
      thumbnail: '/images/courses/cloud-aws.jpg',
      rating: 4.8,
      reviews: 241,
      duration: '44 Hours',
      level: 'INTERMEDIATE' as const,
      price: 5499,
      originalPrice: 10999,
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
      category: 'Full Stack',
      instructor: 'Kiran Rao',
      instructorAvatar: '/images/faculty/kiran-rao.jpg',
      thumbnail: '/images/courses/react-node.jpg',
      rating: 4.9,
      reviews: 389,
      duration: '60 Hours',
      level: 'ADVANCED' as const,
      price: 6999,
      originalPrice: 13999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['Advanced React Patterns', 'Microservices', 'Docker', 'Redis', 'WebSockets'],
      isPublished: true,
    },
    {
      id: 6,
      title: 'DevOps & CI/CD Pipeline',
      slug: 'devops-cicd-pipeline',
      category: 'DevOps',
      instructor: 'Amit Singh',
      instructorAvatar: '/images/faculty/amit-singh.jpg',
      thumbnail: '/images/courses/devops-cicd.jpg',
      rating: 4.7,
      reviews: 167,
      duration: '40 Hours',
      level: 'INTERMEDIATE' as const,
      price: 4499,
      originalPrice: 8999,
      partner: 'CareerCatch',
      certificateType: 'Professional Certificate',
      skills: ['Docker', 'Kubernetes', 'GitHub Actions', 'Terraform', 'Monitoring'],
      isPublished: true,
    },
    {
      id: 7,
      title: 'Programming for Everybody (Getting Started with Python)',
      slug: 'programming-for-everybody-python',
      category: 'Data Science',
      instructor: 'Charles Severance',
      instructorAvatar: '/images/faculty/ravi-kumar.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.8,
      reviews: 43280,
      duration: '19 Hours',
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
      category: 'Data Science',
      instructor: 'Google Career Certificates Staff',
      instructorAvatar: '/images/faculty/priya-sharma.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.8,
      reviews: 142500,
      duration: '6 Months • 10 hrs/week',
      level: 'BEGINNER' as const,
      price: 4999,
      originalPrice: 9999,
      partner: 'Google',
      certificateType: 'Professional Certificate',
      skills: ['Data Analysis', 'Spreadsheets', 'SQL', 'Tableau', 'R Programming'],
      isPublished: true,
    },
    {
      id: 9,
      title: 'IBM Data Science Professional Certificate',
      slug: 'ibm-data-science',
      category: 'Data Science',
      instructor: 'Alex Aklson & IBM Team',
      instructorAvatar: '/images/faculty/ravi-kumar.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.7,
      reviews: 69400,
      duration: '5 Months • 8 hrs/week',
      level: 'BEGINNER' as const,
      price: 5499,
      originalPrice: 10999,
      partner: 'IBM',
      certificateType: 'Professional Certificate',
      skills: ['Python', 'SQL', 'Data Science Methodology', 'Machine Learning', 'GitHub'],
      isPublished: true,
    },
    {
      id: 10,
      title: 'Machine Learning Specialization',
      slug: 'machine-learning-specialization',
      category: 'Data Science',
      instructor: 'Andrew Ng',
      instructorAvatar: '/images/faculty/priya-sharma.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.9,
      reviews: 19800,
      duration: '3 Months • 9 hrs/week',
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
      category: 'Data Science',
      instructor: 'Christopher Brooks',
      instructorAvatar: '/images/faculty/ravi-kumar.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.7,
      reviews: 31200,
      duration: '4 Months • 10 hrs/week',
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
      category: 'Data Science',
      instructor: 'Andrew Ng & Younes Bensouda Mourri',
      instructorAvatar: '/images/faculty/priya-sharma.jpg',
      thumbnail: '/images/courses/datascience-ai.jpg',
      rating: 4.9,
      reviews: 14200,
      duration: '3 Months • 8 hrs/week',
      level: 'ADVANCED' as const,
      price: 6999,
      originalPrice: 13999,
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

  // 8. Seed Sample Enrollments
  const sampleEnrollments = [
    { email: 'aarav.sharma@careercatch.in', studentName: 'Aarav Sharma', phone: '+91 98450 11223', courseId: 1, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1001', amount: 4999 },
    { email: 'aarav.sharma@careercatch.in', studentName: 'Aarav Sharma', phone: '+91 98450 11223', courseId: 5, status: 'PENDING' as const, paymentId: 'pay_CC2026_1002', amount: 6999 },
    { email: 'diya.nair@careercatch.in', studentName: 'Diya Nair', phone: '+91 97401 44556', courseId: 2, status: 'COMPLETED' as const, paymentId: 'pay_CC2026_1003', amount: 5999 },
    { email: 'diya.nair@careercatch.in', studentName: 'Diya Nair', phone: '+91 97401 44556', courseId: 10, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1004', amount: 5999 },
    { email: 'rohan.kulkarni@careercatch.in', studentName: 'Rohan Kulkarni', phone: '+91 98203 77889', courseId: 4, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1005', amount: 5499 },
    { email: 'rohan.kulkarni@careercatch.in', studentName: 'Rohan Kulkarni', phone: '+91 98203 77889', courseId: 6, status: 'COMPLETED' as const, paymentId: 'pay_CC2026_1006', amount: 4499 },
    { email: 'sneha.reddy@careercatch.in', studentName: 'Sneha Reddy', phone: '+91 99001 33445', courseId: 3, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1007', amount: 3999 },
    { email: 'kabir.verma@careercatch.in', studentName: 'Kabir Verma', phone: '+91 98112 66778', courseId: 5, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1008', amount: 6999 },
    { email: 'meera.krishnan@careercatch.in', studentName: 'Meera Krishnan', phone: '+91 98409 55443', courseId: 12, status: 'CONFIRMED' as const, paymentId: 'pay_CC2026_1009', amount: 6999 },
  ]

  for (const enr of sampleEnrollments) {
    const exists = await prisma.enrollment.findFirst({
      where: { email: enr.email, courseId: enr.courseId },
    })
    if (!exists) {
      await prisma.enrollment.create({ data: enr })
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
