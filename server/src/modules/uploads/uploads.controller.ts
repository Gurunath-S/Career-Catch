import { Request, Response, NextFunction } from 'express'
import fs from 'fs'
import path from 'path'
import { generatePresignedUploadUrl, getObjectFromS3, headObjectFromS3 } from '../../config/s3'
import { successResponse } from '../../utils/apiResponse'
import { ApiError } from '../../utils/apiError'
import { Readable } from 'stream'

// Temporary demo override: streams the local demo MP4 instead of S3.
// Set to false when wiring up the real video streaming pipeline.
const USE_DEMO_VIDEO_STREAM = true

function resolveDemoVideoPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), '../client/apps/website/public/videos/SpiderMan-01.mp4'),
    path.resolve(process.cwd(), 'client/apps/website/public/videos/SpiderMan-01.mp4'),
    path.resolve(__dirname, '../../../../client/apps/website/public/videos/SpiderMan-01.mp4'),
    path.resolve(process.cwd(), '../client/apps/demo-video/SpiderMan-01.mp4'),
    path.resolve(process.cwd(), 'client/apps/demo-video/SpiderMan-01.mp4'),
    path.resolve(__dirname, '../../../../client/apps/demo-video/SpiderMan-01.mp4'),
  ]
  return candidates.find((p) => fs.existsSync(p)) ?? null
}

export async function requestPresignedUrl(req: Request, res: Response, next: NextFunction) {
  try {
    const { fileName, fileType, folder } = req.body

    // Validate mime type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(fileType)) {
      throw ApiError.badRequest('Invalid file format. Only JPEG, PNG, WebP, and SVG are supported.')
    }

    const result = await generatePresignedUploadUrl({
      fileName,
      fileType,
      folder: folder || 'events',
    })

    return successResponse(res, result, 'Presigned upload URL generated successfully')
  } catch (error) {
    next(error)
  }
}

/**
 * Streams media from AWS S3 with HTTP 206 Partial Content range request support.
 */
export async function streamMedia(req: Request, res: Response, next: NextFunction) {
  try {
    if (USE_DEMO_VIDEO_STREAM) {
      const demoPath = resolveDemoVideoPath()
      if (demoPath) {
        const stat = await fs.promises.stat(demoPath)
        const fileSize = stat.size
        const range = req.headers.range

        if (range) {
          const parts = range.replace(/bytes=/, '').split('-')
          const start = Math.max(0, parseInt(parts[0], 10) || 0)
          const end = parts[1]
            ? Math.min(fileSize - 1, parseInt(parts[1], 10))
            : fileSize - 1

          if (start >= fileSize || start > end) {
            res.writeHead(416, {
              'Content-Range': `bytes */${fileSize}`,
            })
            return res.end()
          }

          const chunkSize = end - start + 1
          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunkSize,
            'Content-Type': 'video/mp4',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges, Content-Length, Content-Type',
          })

          const stream = fs.createReadStream(demoPath, { start, end })
          stream.on('error', next)
          return stream.pipe(res)
        }

        res.writeHead(200, {
          'Content-Length': fileSize,
          'Content-Type': 'video/mp4',
          'Accept-Ranges': 'bytes',
          'Access-Control-Allow-Origin': '*',
        })
        const stream = fs.createReadStream(demoPath)
        stream.on('error', next)
        return stream.pipe(res)
      }
    }

    const rawKey = req.params.key
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey
    if (!key) throw ApiError.badRequest('Missing media key')

    const head = await headObjectFromS3(key)
    const fileSize = head.ContentLength || 0

    const mimeMap: Record<string, string> = {
      mkv: 'video/x-matroska',
      mp4: 'video/mp4',
      webm: 'video/webm',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
    }
    const ext = key.split('.').pop()?.toLowerCase() || ''
    const contentType = head.ContentType || mimeMap[ext] || 'video/mp4'

    const range = req.headers.range
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-')
      const start = parseInt(parts[0], 10)
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1
      const chunkSize = end - start + 1

      const s3Response = await getObjectFromS3(key, `bytes=${start}-${end}`)

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges, Content-Length, Content-Type',
      })

      if (s3Response.Body instanceof Readable) {
        s3Response.Body.pipe(res)
      } else {
        res.end()
      }
    } else {
      const s3Response = await getObjectFromS3(key)
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
      })
      if (s3Response.Body instanceof Readable) {
        s3Response.Body.pipe(res)
      } else {
        res.end()
      }
    }
  } catch (error) {
    next(error)
  }
}

/**
 * Public asset proxy for images / files stored in S3.
 */
export async function getFile(req: Request, res: Response, next: NextFunction) {
  try {
    const rawKey = req.params.key
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey
    if (!key) throw ApiError.badRequest('Missing file key')

    const s3Response = await getObjectFromS3(key)
    const ext = key.split('.').pop()?.toLowerCase() || ''
    const mimeMap: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      svg: 'image/svg+xml',
    }
    const contentType = s3Response.ContentType || mimeMap[ext] || 'application/octet-stream'

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': s3Response.ContentLength,
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*',
    })

    if (s3Response.Body instanceof Readable) {
      s3Response.Body.pipe(res)
    } else {
      res.end()
    }
  } catch (error) {
    next(error)
  }
}

/**
 * Local simulation upload handler for dev environments where live AWS S3 credentials are unset.
 */
export async function directUploadSimulation(req: Request, res: Response, next: NextFunction) {
  try {
    const key = req.query.key as string
    if (!key) throw ApiError.badRequest('Missing upload key')

    // Accepts raw image buffer or stream
    return res.status(200).json({
      success: true,
      message: 'File simulated successfully to local asset store',
      fileKey: key,
      url: `/uploads/${key}`,
    })
  } catch (error) {
    next(error)
  }
}
