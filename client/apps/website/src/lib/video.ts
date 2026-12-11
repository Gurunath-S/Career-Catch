/**
 * CareerCatch Video & Streaming Configuration
 * 
 * Strict course isolation rules:
 * - "Cloud Computing with AWS" (`cloud-computing-aws`, ID: 4) uniquely owns the AWS S3 video stream (`SpiderMan-01.mp4`, `SpiderMan-02.mp4`, `SpiderMan-03.mp4`).
 * - All other courses use non-S3 local videos (`/videos/lecture-1.mp4`, etc.) and MUST NEVER share or access the AWS S3 media stream.
 */

export const AWS_COURSE_SLUG = 'cloud-computing-aws'
export const AWS_COURSE_ID = 4

/**
 * Temporary demo override: forces all video players to play the local demo video
 * (`client/apps/demo-video/SpiderMan-01.mp4` copied to `public/videos/SpiderMan-01.mp4`).
 * Set `USE_DEMO_VIDEO` to `false` when wiring the real video streaming pipeline.
 */
export const DEMO_VIDEO_URL = '/videos/SpiderMan-01.mp4'
export const USE_DEMO_VIDEO = true

export const S3_AWS_VIDEOS = [
  '/api/v1/uploads/stream/SpiderMan-01.mp4',
  '/api/v1/uploads/stream/SpiderMan-02.mp4',
  '/api/v1/uploads/stream/SpiderMan-03.mp4',
]

export const LOCAL_COURSE_VIDEOS = [
  '/videos/lecture-1.mp4',
  '/videos/lecture-2.mp4',
  '/videos/lecture-3.mp4',
]

/**
 * Checks whether a given course is the designated AWS S3 course.
 */
export function isAwsS3Course(
  course?: { id?: number | string; slug?: string } | null
): boolean {
  if (!course) return false
  return (
    course.slug === AWS_COURSE_SLUG ||
    String(course.id) === String(AWS_COURSE_ID)
  )
}

/**
 * Resolves video URLs. If a relative /api/v1 stream URL is provided,
 * returns the full API base URL or respects local/proxy rewrites.
 */
export function resolveVideoUrl(url?: string | null): string {
  if (USE_DEMO_VIDEO) return DEMO_VIDEO_URL
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  if (url.startsWith('/api/v1/')) {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'
    const origin = apiBase.replace(/\/api\/v1\/?$/, '')
    return `${origin}${url}`
  }
  return url
}

/**
 * Retrieves the preview video for a course.
 * - AWS course: Returns the AWS S3 SpiderMan-01 video.
 * - Other courses: Returns standard non-S3 local preview video.
 */
export function getCoursePreviewVideo(
  course?: { id?: number | string; slug?: string } | null
): string {
  if (USE_DEMO_VIDEO) return DEMO_VIDEO_URL
  if (isAwsS3Course(course)) {
    return resolveVideoUrl(S3_AWS_VIDEOS[0])
  }
  return LOCAL_COURSE_VIDEOS[0]
}

/**
 * Retrieves the video URL for a lecture within a course.
 * Guarantees that:
 * 1. The AWS course always gets AWS S3 streaming video.
 * 2. Non-AWS courses NEVER get AWS S3 videos (any accidental S3 URLs are sanitized to local course videos).
 */
export function getLectureVideoUrl(
  course: { id?: number | string; slug?: string } | null | undefined,
  lectureVideoUrl?: string | null,
  index: number = 0
): string {
  if (USE_DEMO_VIDEO) return DEMO_VIDEO_URL
  const isAws = isAwsS3Course(course)

  if (isAws) {
    if (
      lectureVideoUrl &&
      (lectureVideoUrl.includes('SpiderMan-') || lectureVideoUrl.includes('uploads/stream'))
    ) {
      return resolveVideoUrl(lectureVideoUrl)
    }
    return resolveVideoUrl(S3_AWS_VIDEOS[index % S3_AWS_VIDEOS.length])
  }

  // Non-AWS courses: block any AWS S3 SpiderMan videos
  if (
    lectureVideoUrl &&
    !lectureVideoUrl.includes('SpiderMan-') &&
    !lectureVideoUrl.includes('my-gg.s3')
  ) {
    return resolveVideoUrl(lectureVideoUrl)
  }

  return LOCAL_COURSE_VIDEOS[index % LOCAL_COURSE_VIDEOS.length]
}

export interface LectureItem {
  id: string
  title: string
  duration: string
  preview?: boolean
  isPreview?: boolean
  description?: string
  videoUrl?: string
}

export interface SyllabusSection {
  module: string
  title?: string
  weeks?: string
  duration?: string
  lecturesCount?: number
  exercise?: string
  topics?: string[]
  lectures?: LectureItem[]
  lessons?: LectureItem[]
}

export const AWS_COURSE_SYLLABUS: SyllabusSection[] = [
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
]
