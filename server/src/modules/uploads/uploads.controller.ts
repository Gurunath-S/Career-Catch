import { Request, Response, NextFunction } from 'express'
import { generatePresignedUploadUrl, getObjectFromS3, headObjectFromS3 } from '../../config/s3'
import { successResponse } from '../../utils/apiResponse'
import { ApiError } from '../../utils/apiError'
import { Readable } from 'stream'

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
