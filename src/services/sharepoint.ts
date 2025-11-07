/**
 * SharePoint Service
 * 
 * Handles all SharePoint operations for image management:
 * - Upload images to SharePoint library
 * - List images from library
 * - Delete images
 * - Generate image URLs
 */

import { Client } from '@microsoft/microsoft-graph-client'
import { sharePointConfig } from '@/lib/auth/msalConfig'
import imageCompression from 'browser-image-compression'

export interface SharePointImage {
  id: string
  name: string
  webUrl: string
  downloadUrl: string
  size: number
  createdDateTime: string
  thumbnailUrl?: string
}

/**
 * Create Microsoft Graph client with access token
 */
function getGraphClient(accessToken: string): Client {
  return Client.init({
    authProvider: (done) => {
      done(null, accessToken)
    },
  })
}

/**
 * Get SharePoint site ID from site URL
 */
export async function getSiteId(accessToken: string): Promise<string> {
  const client = getGraphClient(accessToken)
  
  // Extract host and site path from URL
  // e.g., https://viu.sharepoint.com/sites/presentations
  const url = new URL(sharePointConfig.siteUrl)
  const hostname = url.hostname
  const sitePath = url.pathname
  
  try {
    const site = await client
      .api(`/sites/${hostname}:${sitePath}`)
      .get()
    
    return site.id
  } catch (error) {
    console.error('Failed to get site ID:', error)
    throw new Error('Could not access SharePoint site. Check configuration and permissions.')
  }
}

/**
 * Get or create the presentation assets folder
 */
async function ensureFolder(client: Client, siteId: string, driveId: string): Promise<string> {
  const folderPath = sharePointConfig.folderPath
  
  try {
    // Try to get existing folder
    const folder = await client
      .api(`/sites/${siteId}/drives/${driveId}/root:/${folderPath}`)
      .get()
    return folder.id
  } catch (error) {
    // Folder doesn't exist, create it
    try {
      const newFolder = await client
        .api(`/sites/${siteId}/drives/${driveId}/root/children`)
        .post({
          name: folderPath,
          folder: {},
          '@microsoft.graph.conflictBehavior': 'rename',
        })
      return newFolder.id
    } catch (createError) {
      console.error('Failed to create folder:', createError)
      throw new Error('Could not create folder in SharePoint')
    }
  }
}

/**
 * Get the default document library drive (usually the first one)
 */
async function getDocumentDrive(client: Client, siteId: string): Promise<any> {
  const drives = await client.api(`/sites/${siteId}/drives`).get()
  
  if (!drives.value || drives.value.length === 0) {
    throw new Error('No document libraries found in SharePoint site')
  }
  
  // Try to find by configured name first
  const configuredLibrary = sharePointConfig.libraryName
  let drive = drives.value.find((d: any) => 
    d.name === configuredLibrary || 
    d.name === 'Documents' || 
    d.name === 'Shared Documents' ||
    d.webUrl?.includes('Freigegebene%20Dokumente') ||
    d.webUrl?.includes('Shared%20Documents')
  )
  
  // If not found, use the first drive
  if (!drive) {
    console.warn(`Library '${configuredLibrary}' not found, using first available drive: ${drives.value[0].name}`)
    drive = drives.value[0]
  }
  
  console.log('Using document library:', drive.name, 'ID:', drive.id)
  return drive
}

/**
 * Compress image before upload
 */
async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 5, // Max 5MB
    maxWidthOrHeight: 2048, // Max dimension 2048px
    useWebWorker: true,
    fileType: file.type,
  }
  
  try {
    const compressedFile = await imageCompression(file, options)
    return compressedFile
  } catch (error) {
    console.warn('Image compression failed, using original:', error)
    return file
  }
}

/**
 * Validate image file
 */
function validateImageFile(file: File): { valid: boolean; error?: string } {
  // Check file type
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Only JPG, PNG, GIF, WEBP, and SVG are allowed.' }
  }
  
  // Check file size (max 10MB before compression)
  const maxSize = 10 * 1024 * 1024 // 10MB
  if (file.size > maxSize) {
    return { valid: false, error: 'File too large. Maximum size is 10MB.' }
  }
  
  return { valid: true }
}

/**
 * Upload image to SharePoint
 */
export async function uploadImage(
  accessToken: string,
  file: File,
  onProgress?: (progress: number) => void
): Promise<SharePointImage> {
  // Validate file
  const validation = validateImageFile(file)
  if (!validation.valid) {
    throw new Error(validation.error)
  }
  
  const client = getGraphClient(accessToken)
  
  try {
    // Get site and drive
    const siteId = await getSiteId(accessToken)
    const drive = await getDocumentDrive(client, siteId)
    
    // Ensure folder exists
    const folderId = await ensureFolder(client, siteId, drive.id)
    
    // Compress image
    const compressedFile = await compressImage(file)
    
    // Generate unique filename
    const timestamp = Date.now()
    const filename = `${timestamp}_${compressedFile.name}`
    
    // Upload file
    const uploadResponse = await client
      .api(`/sites/${siteId}/drives/${drive.id}/items/${folderId}:/${filename}:/content`)
      .put(compressedFile)
    
    // Get download URL
    const downloadUrl = uploadResponse['@microsoft.graph.downloadUrl']
    
    return {
      id: uploadResponse.id,
      name: uploadResponse.name,
      webUrl: uploadResponse.webUrl,
      downloadUrl,
      size: uploadResponse.size,
      createdDateTime: uploadResponse.createdDateTime,
    }
  } catch (error) {
    console.error('Upload failed:', error)
    throw new Error('Failed to upload image to SharePoint')
  }
}

/**
 * List all images from SharePoint folder
 */
export async function listImages(accessToken: string): Promise<SharePointImage[]> {
  const client = getGraphClient(accessToken)
  
  try {
    const siteId = await getSiteId(accessToken)
    const drive = await getDocumentDrive(client, siteId)
    
    // Try to get folder items
    try {
      const folderPath = sharePointConfig.folderPath
      const items = await client
        .api(`/sites/${siteId}/drives/${drive.id}/root:/${folderPath}:/children`)
        .get()
      
      // Filter for images only
      const images = items.value
        .filter((item: any) => item.file && item.file.mimeType?.startsWith('image/'))
        .map((item: any) => ({
          id: item.id,
          name: item.name,
          webUrl: item.webUrl,
          downloadUrl: item['@microsoft.graph.downloadUrl'],
          size: item.size,
          createdDateTime: item.createdDateTime,
        }))
      
      return images
    } catch (error) {
      // Folder doesn't exist yet
      return []
    }
  } catch (error) {
    console.error('Failed to list images:', error)
    throw new Error('Failed to load images from SharePoint')
  }
}

/**
 * Delete image from SharePoint
 */
export async function deleteImage(accessToken: string, itemId: string): Promise<void> {
  const client = getGraphClient(accessToken)
  
  try {
    const siteId = await getSiteId(accessToken)
    const drive = await getDocumentDrive(client, siteId)
    
    await client
      .api(`/sites/${siteId}/drives/${drive.id}/items/${itemId}`)
      .delete()
  } catch (error) {
    console.error('Failed to delete image:', error)
    throw new Error('Failed to delete image from SharePoint')
  }
}

/**
 * Get thumbnail URL for image
 */
export async function getThumbnailUrl(
  accessToken: string,
  itemId: string
): Promise<string | null> {
  const client = getGraphClient(accessToken)
  
  try {
    const siteId = await getSiteId(accessToken)
    const drive = await getDocumentDrive(client, siteId)
    
    const thumbnails = await client
      .api(`/sites/${siteId}/drives/${drive.id}/items/${itemId}/thumbnails`)
      .get()
    
    if (thumbnails.value && thumbnails.value.length > 0) {
      return thumbnails.value[0].medium?.url || thumbnails.value[0].large?.url || null
    }
    
    return null
  } catch (error) {
    console.warn('Failed to get thumbnail:', error)
    return null
  }
}
