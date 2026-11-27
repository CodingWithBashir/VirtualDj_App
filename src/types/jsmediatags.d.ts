declare module 'jsmediatags' {
  export function read(file: File | Blob, handlers: {
    onSuccess: (tag: { tags: Record<string, unknown> }) => void
    onError: (err: { type: string; info?: string }) => void
  }): void
}
