export interface Toast {
  message: string
  /** Optional link shown after the message */
  action?: { label: string; to: string }
}

/** One short confirmation message at the bottom of the screen. */
export function useNotice() {
  const toast = useState<Toast | null>('toast', () => null)
  const timer = useState<ReturnType<typeof setTimeout> | null>('toast-timer', () => null)

  const dismiss = () => {
    if (timer.value) clearTimeout(timer.value)
    toast.value = null
  }

  const show = (next: Toast, duration = 3500) => {
    dismiss()
    toast.value = next
    if (import.meta.client) timer.value = setTimeout(dismiss, duration)
  }

  return { toast, show, dismiss }
}
