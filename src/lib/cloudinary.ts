/**
 * Cloudinary Utility
 * 
 * Provides functions for uploading images to Cloudinary CDN
 */

export interface CloudinaryUploadResponse {
  url: string
  publicId: string
  width: number
  height: number
  format: string
  bytes: number
}

/**
 * Upload an image to Cloudinary
 * 
 * @param file - File to upload
 * @param folder - Optional folder path in Cloudinary
 * @returns Upload result with URL and metadata
 */
export async function uploadToCloudinary(
  file: File,
  folder: string = 'user-uploads'
): Promise<CloudinaryUploadResponse> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

  if (!cloudName) {
    throw new Error('Cloudinary cloud name not configured')
  }

  // Create form data
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', 'bloomly-uploads') // You'll need to create this in Cloudinary
  formData.append('folder', folder)

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    )

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || 'Failed to upload image')
    }

    const data = await response.json()

    return {
      url: data.secure_url,
      publicId: data.public_id,
      width: data.width,
      height: data.height,
      format: data.format,
      bytes: data.bytes,
    }
  } catch (error: any) {
    console.error('Cloudinary upload error:', error)
    throw new Error(error.message || 'Failed to upload image to Cloudinary')
  }
}

/**
 * Client-side image upload helper
 * 
 * @param file - File to upload
 * @returns Upload result
 */
export async function uploadImageClient(file: File): Promise<CloudinaryUploadResponse> {
  // Validate file type
  if (!file.type.startsWith('image/')) {
    throw new Error('File must be an image')
  }

  // Validate file size (max 10MB)
  const maxSize = 10 * 1024 * 1024
  if (file.size > maxSize) {
    throw new Error('Image must be less than 10MB')
  }

  return uploadToCloudinary(file, 'user-uploads')
}

/**
 * Get optimized image URL from Cloudinary
 * 
 * @param publicId - Cloudinary public ID
 * @param transformations - Image transformation options
 * @returns Optimized image URL
 */
export function getOptimizedImageUrl(
  publicId: string,
  transformations?: {
    width?: number
    height?: number
    quality?: number
    format?: 'auto' | 'webp' | 'jpg' | 'png'
  }
): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

  if (!cloudName) {
    throw new Error('Cloudinary cloud name not configured')
  }

  const { width, height, quality = 'auto', format = 'auto' } = transformations || {}

  let transformStr = `q_${quality},f_${format}`

  if (width) transformStr += `,w_${width}`
  if (height) transformStr += `,h_${height}`

  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformStr}/${publicId}`
}
