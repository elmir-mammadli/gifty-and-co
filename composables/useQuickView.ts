/** Which gift, if any, is open in the quick-view dialog. */
export function useQuickView() {
  const giftId = useState<string | null>('quick-view', () => null)
  return {
    giftId,
    open: (id: string) => (giftId.value = id),
    close: () => (giftId.value = null)
  }
}
