import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  ImagePlus,
  Link2,
  Loader2,
  Upload,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { extract_message } from '@/api/client'
import {
  useUploadMedia,
  type UploadFolder,
  type UploadResourceType,
} from '@/api/uploadsApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const DEFAULT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

export interface ImagePreviewThumbProps {
  url: string
  alt: string
  onRemove?: () => void
  onMoveLeft?: () => void
  onMoveRight?: () => void
  disabled?: boolean
  aspectClassName?: string
  className?: string
}

export function ImagePreviewThumb({
  url,
  alt,
  onRemove,
  onMoveLeft,
  onMoveRight,
  disabled = false,
  aspectClassName = 'aspect-video',
  className,
}: ImagePreviewThumbProps) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [url])

  const showReorder = Boolean(onMoveLeft || onMoveRight)

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-lg border border-border bg-muted',
        aspectClassName,
        className,
      )}
    >
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-muted-foreground">
          <ImageOff className="h-4 w-4 shrink-0" />
          <span className="w-full truncate px-1">Preview unavailable</span>
        </div>
      ) : (
        <img
          src={url}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}

      {onRemove && (
        <button
          type="button"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Remove ${alt}`}
          className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/75 text-white shadow-xs transition-opacity hover:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {showReorder && (
        <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          {onMoveLeft && (
            <button
              type="button"
              disabled={disabled}
              onClick={onMoveLeft}
              aria-label={`Move ${alt} earlier`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-950/75 text-white shadow-xs hover:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          )}
          {onMoveRight && (
            <button
              type="button"
              disabled={disabled}
              onClick={onMoveRight}
              aria-label={`Move ${alt} later`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-950/75 text-white shadow-xs hover:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

interface ImageUploadFieldBaseProps {
  id?: string
  folder?: UploadFolder
  resourceType?: UploadResourceType
  accept?: string
  maxFiles?: number
  maxSizeBytes?: number
  disabled?: boolean
  allowUrlInput?: boolean
  placeholder?: string
  helperText?: string
  previewAlt?: string
  className?: string
}

export interface SingleImageUploadFieldProps extends ImageUploadFieldBaseProps {
  multiple?: false
  value?: string
  onChange: (value: string) => void
}

export interface MultiImageUploadFieldProps extends ImageUploadFieldBaseProps {
  multiple: true
  value?: string[]
  onChange: (value: string[]) => void
}

export type ImageUploadFieldProps =
  | SingleImageUploadFieldProps
  | MultiImageUploadFieldProps

export function ImageUploadField(props: ImageUploadFieldProps) {
  const {
    id,
    folder = 'general',
    resourceType = 'image',
    accept = 'image/*',
    maxFiles,
    maxSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
    disabled = false,
    allowUrlInput = true,
    placeholder,
    helperText,
    previewAlt,
    className,
  } = props

  const isMultiple = props.multiple === true
  const singleValue = !isMultiple && typeof props.value === 'string' ? props.value.trim() : ''
  const multiValues = useMemo(() => {
    if (!isMultiple || !Array.isArray(props.value)) return []
    const seen = new Set<string>()
    const clean: string[] = []
    for (const raw of props.value) {
      const trimmed = typeof raw === 'string' ? raw.trim() : ''
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed)
        clean.push(trimmed)
      }
    }
    return clean
  }, [isMultiple, props.value])

  const latestMultiRef = useRef<string[]>(multiValues)
  latestMultiRef.current = multiValues

  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef(0)
  const [isDragging, setIsDragging] = useState(false)
  const [showUrlHelper, setShowUrlHelper] = useState(false)
  const [urlDraft, setUrlDraft] = useState('')

  const uploadMedia = useUploadMedia({ folder, resourceType })
  const isUploading = uploadMedia.isPending
  const isDisabled = Boolean(disabled || isUploading)

  const validateFiles = useCallback(
    (incoming: File[]): File[] => {
      const valid: File[] = []
      const requiresImage = accept.trim().toLowerCase().startsWith('image/')

      for (const file of incoming) {
        if (requiresImage && file.type && !file.type.startsWith('image/')) {
          toast.error(`${file.name} is not a supported image file`)
          continue
        }
        if (maxSizeBytes > 0 && file.size > maxSizeBytes) {
          const maxMb = Math.max(1, Math.round(maxSizeBytes / (1024 * 1024)))
          toast.error(`${file.name} exceeds the ${maxMb} MB file size limit`)
          continue
        }
        valid.push(file)
      }

      if (!isMultiple) {
        return valid.slice(0, 1)
      }

      if (typeof maxFiles === 'number' && maxFiles > 0) {
        const remaining = maxFiles - latestMultiRef.current.length
        if (remaining <= 0) {
          toast.error(`You can upload up to ${maxFiles} images`)
          return []
        }
        if (valid.length > remaining) {
          toast.error(`Only ${remaining} more image${remaining === 1 ? '' : 's'} allowed (max ${maxFiles})`)
          return valid.slice(0, remaining)
        }
      }

      return valid
    },
    [accept, isMultiple, maxFiles, maxSizeBytes],
  )

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      if (isDisabled) return
      const validFiles = validateFiles(Array.from(fileList))
      if (validFiles.length === 0) return

      let toastedPerFile = false

      try {
        if (isMultiple) {
          await uploadMedia.uploadFiles(validFiles, {
            folder,
            resourceType,
            onFileSuccess: (result) => {
              const nextUrl = result.secure_url
              if (!nextUrl) return
              if (!latestMultiRef.current.includes(nextUrl)) {
                const updated = [...latestMultiRef.current, nextUrl]
                latestMultiRef.current = updated
                props.onChange(updated)
              }
            },
            onFileError: (message) => {
              toastedPerFile = true
              toast.error(message)
            },
          })
        } else {
          const uploaded = await uploadMedia.uploadFile(validFiles[0], {
            folder,
            resourceType,
          })
          props.onChange(uploaded.secure_url)
        }
      } catch (err) {
        if (!toastedPerFile) {
          toast.error(extract_message(err, 'Failed to upload image'))
        }
      }
    },
    [folder, isDisabled, isMultiple, props, resourceType, uploadMedia, validateFiles],
  )

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void handleFilesSelected(e.target.files)
    }
    e.target.value = ''
  }

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (isDisabled) return
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (isDisabled) return
    e.dataTransfer.dropEffect = 'copy'
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) {
      setIsDragging(false)
    }
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)
    if (isDisabled) return
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleFilesSelected(e.dataTransfer.files)
    }
  }

  const openFilePicker = () => {
    if (isDisabled) return
    inputRef.current?.click()
  }

  const handleDropzoneKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (isDisabled) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      openFilePicker()
    }
  }

  const handleRemoveMulti = (index: number) => {
    if (!isMultiple || isDisabled) return
    props.onChange(multiValues.filter((_, i) => i !== index))
  }

  const handleMoveMulti = (fromIndex: number, toIndex: number) => {
    if (!isMultiple || isDisabled) return
    if (toIndex < 0 || toIndex >= multiValues.length || fromIndex === toIndex) return
    const next = [...multiValues]
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    props.onChange(next)
  }

  const handleApplyUrl = () => {
    if (isDisabled) return
    const trimmed = urlDraft.trim()
    if (!trimmed) {
      toast.error('Please enter an image URL')
      return
    }
    if (!/^(https?:\/\/|\/)/i.test(trimmed)) {
      toast.error('Enter a valid image URL starting with https:// or http://')
      return
    }

    if (isMultiple) {
      if (typeof maxFiles === 'number' && maxFiles > 0 && multiValues.length >= maxFiles) {
        toast.error(`You can add up to ${maxFiles} images`)
        return
      }
      if (!multiValues.includes(trimmed)) {
        props.onChange([...multiValues, trimmed])
      }
    } else {
      props.onChange(trimmed)
    }

    setUrlDraft('')
    setShowUrlHelper(false)
  }

  const hasSinglePreview = !isMultiple && singleValue.length > 0
  const hasMultiPreviews = isMultiple && multiValues.length > 0
  const reachedMaxFiles =
    isMultiple && typeof maxFiles === 'number' && maxFiles > 0 && multiValues.length >= maxFiles

  const defaultPlaceholder = isMultiple
    ? 'Drag and drop images here, or click to upload'
    : hasSinglePreview
      ? 'Drag and drop or click to replace image'
      : 'Drag and drop an image here, or click to upload'

  const maxSizeMb = Math.max(1, Math.round(maxSizeBytes / (1024 * 1024)))

  return (
    <div className={cn('space-y-2.5', className)}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        multiple={isMultiple}
        disabled={isDisabled}
        onChange={handleFileInputChange}
        className="sr-only"
      />

      {hasSinglePreview && (
        <div className="max-w-[240px]">
          <ImagePreviewThumb
            url={singleValue}
            alt={previewAlt ?? 'Uploaded image preview'}
            disabled={isDisabled}
            onRemove={() => props.onChange('')}
          />
        </div>
      )}

      {hasMultiPreviews && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {multiValues.map((url, idx) => (
            <ImagePreviewThumb
              key={url}
              url={url}
              alt={`${previewAlt ?? 'Gallery image'} ${idx + 1}`}
              disabled={isDisabled}
              onRemove={() => handleRemoveMulti(idx)}
              onMoveLeft={idx > 0 ? () => handleMoveMulti(idx, idx - 1) : undefined}
              onMoveRight={
                idx < multiValues.length - 1 ? () => handleMoveMulti(idx, idx + 1) : undefined
              }
            />
          ))}
        </div>
      )}

      {!reachedMaxFiles && (
        <div
          role="button"
          tabIndex={isDisabled ? -1 : 0}
          aria-disabled={isDisabled}
          onClick={openFilePicker}
          onKeyDown={handleDropzoneKeyDown}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/40 px-4 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            hasSinglePreview ? 'py-3' : 'py-5',
            isDragging && !isDisabled && 'border-accent bg-accent/5',
            isDisabled
              ? 'cursor-not-allowed opacity-60'
              : 'cursor-pointer hover:border-foreground/30 hover:bg-muted/70',
          )}
        >
          {isUploading ? (
            <div className="flex w-full max-w-xs flex-col items-center gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
                <span>Uploading… {uploadMedia.progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-accent transition-all duration-150"
                  style={{ width: `${uploadMedia.progress}%` }}
                />
              </div>
              {uploadMedia.fileStates.length > 1 && (
                <div className="flex w-full flex-col gap-1 text-left text-[11px] text-muted-foreground">
                  {uploadMedia.fileStates.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">{item.fileName}</span>
                      <span className="shrink-0 tabular-nums">
                        {item.status === 'error'
                          ? 'Failed'
                          : item.status === 'success'
                            ? 'Done'
                            : `${item.progress}%`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs">
                {hasSinglePreview || hasMultiPreviews ? (
                  <ImagePlus className="h-4 w-4" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
              </div>
              <p className="text-sm font-medium text-foreground">
                {placeholder ?? defaultPlaceholder}
              </p>
              <p className="text-xs text-muted-foreground">
                {helperText ??
                  `PNG, JPG, WebP, or GIF up to ${maxSizeMb} MB${
                    isMultiple && maxFiles ? ` (${multiValues.length}/${maxFiles})` : ''
                  }`}
              </p>
            </>
          )}
        </div>
      )}

      {allowUrlInput && !reachedMaxFiles && (
        <div>
          {!showUrlHelper ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isDisabled}
              onClick={() => setShowUrlHelper(true)}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Or paste image URL</span>
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="url"
                inputMode="url"
                disabled={isDisabled}
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    e.stopPropagation()
                    handleApplyUrl()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    setShowUrlHelper(false)
                    setUrlDraft('')
                  }
                }}
                placeholder="https://example.com/image.jpg"
                className="h-8 flex-1 min-w-[200px] text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isDisabled}
                onClick={handleApplyUrl}
              >
                {isMultiple ? 'Add' : 'Apply'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isDisabled}
                onClick={() => {
                  setShowUrlHelper(false)
                  setUrlDraft('')
                }}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export type ImageGalleryUploadFieldProps = Omit<MultiImageUploadFieldProps, 'multiple'>

export function ImageGalleryUploadField(props: ImageGalleryUploadFieldProps) {
  return <ImageUploadField {...props} multiple />
}
