'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/lib/auth/authContext'
import { uploadImage, listImages, deleteImage, SharePointImage } from '@/services/sharepoint'
import toast from 'react-hot-toast'

export default function ImageBrowser() {
  const { account, isAuthenticated, isLoading: authLoading, login, logout, getAccessToken } = useAuth()
  const [images, setImages] = useState<SharePointImage[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Load images when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadImages()
    }
  }, [isAuthenticated])

  const loadImages = async () => {
    setIsLoadingImages(true)
    try {
      const token = await getAccessToken()
      if (!token) {
        toast.error('Failed to get access token')
        return
      }

      const loadedImages = await listImages(token)
      setImages(loadedImages.sort((a, b) => 
        new Date(b.createdDateTime).getTime() - new Date(a.createdDateTime).getTime()
      ))
    } catch (error) {
      console.error('Failed to load images:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to load images')
    } finally {
      setIsLoadingImages(false)
    }
  }

  const handleLogin = async () => {
    try {
      await login()
      toast.success('Signed in successfully!')
    } catch (error) {
      console.error('Login failed:', error)
      toast.error('Failed to sign in')
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      setImages([])
      toast.success('Signed out successfully!')
    } catch (error) {
      console.error('Logout failed:', error)
      toast.error('Failed to sign out')
    }
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setIsUploading(true)
    setUploadProgress(0)

    try {
      const token = await getAccessToken()
      if (!token) {
        toast.error('Failed to get access token')
        return
      }

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const uploadToast = toast.loading(`Uploading ${file.name}...`)

        try {
          const uploadedImage = await uploadImage(token, file, (progress) => {
            setUploadProgress(progress)
          })

          setImages((prev) => [uploadedImage, ...prev])
          toast.success(`${file.name} uploaded successfully!`, { id: uploadToast })
        } catch (error) {
          console.error(`Failed to upload ${file.name}:`, error)
          toast.error(
            error instanceof Error ? error.message : `Failed to upload ${file.name}`,
            { id: uploadToast }
          )
        }
      }
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleCopyMarkdown = (image: SharePointImage) => {
    const markdown = `![${image.name}](${image.downloadUrl})`
    navigator.clipboard.writeText(markdown)
    toast.success('Markdown copied to clipboard!')
  }

  const handleDelete = async (image: SharePointImage) => {
    if (!confirm(`Delete ${image.name}?`)) return

    try {
      const token = await getAccessToken()
      if (!token) {
        toast.error('Failed to get access token')
        return
      }

      await deleteImage(token, image.id)
      setImages((prev) => prev.filter((img) => img.id !== image.id))
      toast.success('Image deleted successfully!')
    } catch (error) {
      console.error('Failed to delete image:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete image')
    }
  }

  const filteredImages = images.filter((img) =>
    img.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Not signed in view
  if (!isAuthenticated) {
    return (
      <div id="images" className="p-4 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h3 className="text-lg font-semibold mb-2 text-gray-200">Sign in to access images</h3>
          <p className="text-sm text-gray-400 mb-4">
            Upload and manage images from SharePoint
          </p>
          <button
            onClick={handleLogin}
            disabled={authLoading}
            className="px-4 py-2 bg-white text-black rounded hover:bg-gray-200 disabled:opacity-50"
          >
            {authLoading ? 'Signing in...' : 'Sign in with Microsoft'}
          </button>
        </div>
      </div>
    )
  }

  // Signed in view
  return (
    <div id="images" className="h-full flex flex-col bg-black">
      {/* Header */}
      <div className="p-3 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={handleUploadClick}
            disabled={isUploading}
            className="px-3 py-1.5 bg-white text-black text-sm rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? '⏳ Uploading...' : '📤 Upload'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            onClick={loadImages}
            disabled={isLoadingImages}
            className="px-3 py-1.5 bg-gray-800 text-white text-sm rounded hover:bg-gray-700 disabled:opacity-50"
            title="Refresh images"
          >
            🔄
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">{account?.name}</span>
          <button
            onClick={handleLogout}
            className="text-xs text-gray-400 hover:text-white"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-gray-800">
        <input
          type="text"
          placeholder="Search images..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-3 py-1.5 bg-gray-900 text-white text-sm rounded border border-gray-800 focus:border-white focus:outline-none"
        />
      </div>

      {/* Upload Progress */}
      {isUploading && uploadProgress > 0 && (
        <div className="p-3 border-b border-gray-800">
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className="bg-white h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Image Grid */}
      <div className="flex-1 overflow-y-auto p-3">
        {isLoadingImages ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-gray-400">Loading images...</div>
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-gray-500">
              <div className="text-4xl mb-2">📁</div>
              <p>{searchQuery ? 'No images found' : 'No images yet'}</p>
              <p className="text-sm mt-2">Upload your first image</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredImages.map((image) => (
              <div
                key={image.id}
                className="group relative aspect-square rounded overflow-hidden border border-gray-800 hover:border-white transition-colors"
              >
                {/* Image */}
                <img
                  src={image.downloadUrl}
                  alt={image.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />

                {/* Overlay with actions */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-80 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <button
                    onClick={() => handleCopyMarkdown(image)}
                    className="px-3 py-1.5 bg-white text-black text-xs rounded hover:bg-gray-200"
                    title="Copy markdown"
                  >
                    📋 Copy
                  </button>
                  <button
                    onClick={() => handleDelete(image)}
                    className="px-3 py-1.5 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                    title="Delete image"
                  >
                    🗑️
                  </button>
                </div>

                {/* Image name */}
                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-80 p-2 text-xs text-white truncate opacity-0 group-hover:opacity-100 transition-opacity">
                  {image.name}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer stats */}
      {images.length > 0 && (
        <div className="p-2 border-t border-gray-800 text-xs text-gray-500 text-center">
          {filteredImages.length} {filteredImages.length === 1 ? 'image' : 'images'}
          {searchQuery && ` (${images.length} total)`}
        </div>
      )}
    </div>
  )
}

