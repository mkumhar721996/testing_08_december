export const MAX_TITLE = 255
export const MAX_DESCRIPTION = 10_000
export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const MAX_FILES = 5
export const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'pdf', 'txt', 'log']

export function formatSize(bytes: number): string {
  if (bytes >= 1048576) {
    return `${(bytes / 1048576).toFixed(bytes % 1048576 ? 1 : 0)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export function validateTitle(title: string): string | null {
  if (!title.trim()) return 'Enter a title.'
  if (title.length > MAX_TITLE) {
    return `The title is ${title.length} characters. Shorten it to ${MAX_TITLE} or fewer.`
  }
  return null
}

export function validateDescription(description: string): string | null {
  if (!description.trim()) return 'Describe what happened. A description is required.'
  if (description.length > MAX_DESCRIPTION) {
    return `The description is ${description.length.toLocaleString('en-US')} characters. Shorten it to ${MAX_DESCRIPTION.toLocaleString('en-US')} or fewer.`
  }
  return null
}

/** The reason a file can't be attached, or null. `attached` is how many files are already held. */
export function checkFile(file: { name: string; size: number }, attached: number): string | null {
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : ''
  if (!ALLOWED_EXTENSIONS.includes(ext)) return 'Attach a PNG, JPG, PDF, plain-text or log file.'
  if (file.size > MAX_FILE_BYTES) {
    return `It is ${formatSize(file.size)}. Files can be up to 10 MB.`
  }
  if (attached >= MAX_FILES) {
    return `A defect holds up to ${MAX_FILES} files. Remove one to add another.`
  }
  return null
}
