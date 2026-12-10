import { useCallback, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { apiClient, extract_message, unwrapEnvelope } from '@/api/client'

export type UploadFolder =
  | 'events'
  | 'blogs'
  | 'cms'
  | 'universities'
  | 'avatars'
  | 'documents'
  | 'general'

export type UploadResourceType = 'image' | 'raw' | 'auto'

export interface UploadSignatureRequest {
  folder?: UploadFolder
  resourceType?: UploadResourceType
}

export interface UploadSignatureResponse {
  uploadUrl: string
  cloudName: string
  apiKey: string
  timestamp: number
  signature: string
  folder: string
  resourceType: string
  params: Record<string, string | number>
}

export interface UploadedMediaResult {
  secure_url: string
  url: string
  public_id: string
  width?: number
  height?: number
  format?: string
  resource_type: string
  bytes: number
  original_filename?: string
}

export type UploadFileStatus = 'pending' | 'uploading' | 'success' | 'error'

export interface UploadFileState {
  id: string
  fileName: string
  status: UploadFileStatus
  progress: number
  result?: UploadedMediaResult
  error?: string
}

export interface UploadMediaOptions {
  folder?: UploadFolder
  resourceType?: UploadResourceType
  signal?: AbortSignal
  onProgress?: (progress: number) => void
}

export interface UploadMediaBatchOptions extends UploadMediaOptions {
  onFileStateChange?: (states: UploadFileState[]) => void
  onFileSuccess?: (result: UploadedMediaResult, index: number, file: File) => void
  onFileError?: (message: string, index: number, file: File) => void
}

export type UploadMediaVariables =
  | File
  | File[]
  | {
      files: File | File[]
      folder?: UploadFolder
      resourceType?: UploadResourceType
      signal?: AbortSignal
      onProgress?: (progress: number) => void
      onFileSuccess?: (result: UploadedMediaResult, index: number, file: File) => void
      onFileError?: (message: string, index: number, file: File) => void
    }

function extractUploadError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: { message?: unknown } | string; message?: unknown }
      | undefined
    if (data && typeof data === 'object' && data.error && typeof data.error === 'object') {
      const cloudMsg = (data.error as { message?: unknown }).message
      if (typeof cloudMsg === 'string' && cloudMsg.trim().length > 0) {
        return cloudMsg.trim()
      }
    }
  } else if (err && typeof err === 'object' && 'error' in err) {
    const errField = (err as { error?: unknown }).error
    if (errField && typeof errField === 'object' && 'message' in errField) {
      const cloudMsg = (errField as { message?: unknown }).message
      if (typeof cloudMsg === 'string' && cloudMsg.trim().length > 0) {
        return cloudMsg.trim()
      }
    }
  }
  return extract_message(err, fallback)
}

function buildCloudinaryFormData(
  signature: UploadSignatureResponse,
  file: File,
): FormData {
  const formData = new FormData()
  const paramEntries =
    signature.params && typeof signature.params === 'object'
      ? Object.entries(signature.params)
      : []

  if (paramEntries.length > 0) {
    for (const [key, value] of paramEntries) {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value))
      }
    }
    if (!('api_key' in signature.params) && signature.apiKey) {
      formData.append('api_key', signature.apiKey)
    }
  } else {
    formData.append('api_key', signature.apiKey)
    formData.append('timestamp', String(signature.timestamp))
    formData.append('signature', signature.signature)
    if (signature.folder) {
      formData.append('folder', signature.folder)
    }
  }

  formData.append('file', file)
  return formData
}

/**
 * Requests a short-lived signed Cloudinary upload payload from the FESHIA API.
 */
export async function requestUploadSignature(
  payload: UploadSignatureRequest = {},
): Promise<UploadSignatureResponse> {
  try {
    const res = await apiClient.post('/uploads/signature', payload)
    const data = unwrapEnvelope<UploadSignatureResponse>(res.data)
    if (!data?.uploadUrl) {
      throw new Error('Upload signature response did not include an uploadUrl')
    }
    return data
  } catch (err) {
    throw new Error(extractUploadError(err, 'Failed to initialize media upload'))
  }
}

/**
 * Uploads a single file directly to Cloudinary using a backend-issued signature.
 * Uses standalone axios rather than apiClient so FESHIA bearer headers are not sent to Cloudinary.
 */
export async function uploadMediaFile(
  file: File,
  options: UploadMediaOptions = {},
): Promise<UploadedMediaResult> {
  const signature = await requestUploadSignature({
    folder: options.folder,
    resourceType: options.resourceType,
  })

  const formData = buildCloudinaryFormData(signature, file)

  try {
    // Plain axios omits apiClient's Authorization header, which Cloudinary rejects.
    const res = await axios.post<UploadedMediaResult>(signature.uploadUrl, formData, {
      signal: options.signal,
      onUploadProgress: (event) => {
        if (!options.onProgress) return
        const total = event.total ?? file.size
        if (total > 0) {
          const percent = Math.min(100, Math.max(0, Math.round((event.loaded / total) * 100)))
          options.onProgress(percent)
        }
      },
    })

    const result = res.data
    if (!result?.secure_url && !result?.url) {
      throw new Error('Upload completed without a media URL')
    }

    options.onProgress?.(100)
    return {
      ...result,
      secure_url: result.secure_url || result.url,
    }
  } catch (err) {
    throw new Error(extractUploadError(err, `Failed to upload ${file.name}`))
  }
}

/**
 * Uploads one or more files directly to Cloudinary and reports per-file and aggregate progress.
 */
export async function uploadMediaFiles(
  files: File[],
  options: UploadMediaBatchOptions = {},
): Promise<UploadedMediaResult[]> {
  if (files.length === 0) {
    return []
  }

  const states: UploadFileState[] = files.map((file, idx) => ({
    id: `${idx}-${file.name}-${file.size}-${file.lastModified}`,
    fileName: file.name,
    status: 'pending',
    progress: 0,
  }))

  const emitStates = () => {
    options.onFileStateChange?.(states.map((state) => ({ ...state })))
    if (options.onProgress) {
      const aggregate = Math.round(
        states.reduce((sum, item) => sum + item.progress, 0) / states.length,
      )
      options.onProgress(aggregate)
    }
  }

  emitStates()

  const results: Array<UploadedMediaResult | undefined> = new Array(files.length)
  const errors: string[] = []

  await Promise.all(
    files.map(async (file, index) => {
      states[index] = {
        ...states[index],
        status: 'uploading',
        progress: 0,
      }
      emitStates()

      try {
        const result = await uploadMediaFile(file, {
          folder: options.folder,
          resourceType: options.resourceType,
          signal: options.signal,
          onProgress: (percent) => {
            states[index] = {
              ...states[index],
              status: 'uploading',
              progress: percent,
            }
            emitStates()
          },
        })

        results[index] = result
        states[index] = {
          ...states[index],
          status: 'success',
          progress: 100,
          result,
        }
        emitStates()
        options.onFileSuccess?.(result, index, file)
      } catch (err) {
        const message = extractUploadError(err, `Failed to upload ${file.name}`)
        errors.push(message)
        states[index] = {
          ...states[index],
          status: 'error',
          error: message,
        }
        emitStates()
        options.onFileError?.(message, index, file)
      }
    }),
  )

  if (errors.length > 0) {
    throw new Error(errors[0])
  }

  return results.filter((item): item is UploadedMediaResult => Boolean(item))
}

export function useUploadSignature() {
  return useMutation({
    mutationFn: (payload?: UploadSignatureRequest) => requestUploadSignature(payload),
  })
}

export function useUploadMedia(
  defaultOptions: Pick<UploadMediaOptions, 'folder' | 'resourceType'> = {},
) {
  const [fileStates, setFileStates] = useState<UploadFileState[]>([])
  const [progress, setProgress] = useState(0)

  const resetUploadState = useCallback(() => {
    setFileStates([])
    setProgress(0)
  }, [])

  const mutation = useMutation({
    mutationFn: async (variables: UploadMediaVariables): Promise<UploadedMediaResult[]> => {
      const isDirectFile = variables instanceof File || Array.isArray(variables)
      const rawFiles = isDirectFile ? variables : variables.files
      const fileList = Array.isArray(rawFiles) ? rawFiles : [rawFiles]

      const folder = isDirectFile
        ? defaultOptions.folder
        : (variables.folder ?? defaultOptions.folder)
      const resourceType = isDirectFile
        ? defaultOptions.resourceType
        : (variables.resourceType ?? defaultOptions.resourceType)
      const signal = isDirectFile ? undefined : variables.signal
      const externalOnProgress = isDirectFile ? undefined : variables.onProgress
      const onFileSuccess = isDirectFile ? undefined : variables.onFileSuccess
      const onFileError = isDirectFile ? undefined : variables.onFileError

      setProgress(0)

      return uploadMediaFiles(fileList, {
        folder,
        resourceType,
        signal,
        onFileStateChange: (nextStates) => {
          setFileStates(nextStates)
        },
        onProgress: (pct) => {
          setProgress(pct)
          externalOnProgress?.(pct)
        },
        onFileSuccess,
        onFileError,
      })
    },
  })

  const uploadFile = useCallback(
    async (file: File, options?: UploadMediaOptions): Promise<UploadedMediaResult> => {
      const results = await mutation.mutateAsync({
        files: file,
        folder: options?.folder,
        resourceType: options?.resourceType,
        signal: options?.signal,
        onProgress: options?.onProgress,
      })
      const first = results[0]
      if (!first) {
        throw new Error(`Failed to upload ${file.name}`)
      }
      return first
    },
    [mutation],
  )

  const uploadFiles = useCallback(
    async (
      files: File[],
      options?: Omit<UploadMediaBatchOptions, 'onFileStateChange'>,
    ): Promise<UploadedMediaResult[]> => {
      return mutation.mutateAsync({
        files,
        folder: options?.folder,
        resourceType: options?.resourceType,
        signal: options?.signal,
        onProgress: options?.onProgress,
        onFileSuccess: options?.onFileSuccess,
        onFileError: options?.onFileError,
      })
    },
    [mutation],
  )

  return {
    ...mutation,
    fileStates,
    progress,
    resetUploadState,
    uploadFile,
    uploadFiles,
  }
}
