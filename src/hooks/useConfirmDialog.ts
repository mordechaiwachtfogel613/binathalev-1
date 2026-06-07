import { useState, useCallback } from 'react'

interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}

interface ConfirmDialogState extends ConfirmOptions {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Imperative hook for triggering a ConfirmDialog programmatically.
 * Replaces browser `confirm()` with an accessible modal.
 *
 * @example
 * const { dialogProps, confirm } = useConfirmDialog()
 *
 * const handleDelete = async () => {
 *   const ok = await confirm({
 *     title: t('deleteTitle'),
 *     description: t('deleteDesc'),
 *     destructive: true,
 *   })
 *   if (!ok) return
 *   await deleteItem()
 * }
 *
 * return (
 *   <>
 *     <Button onClick={handleDelete}>Delete</Button>
 *     <ConfirmDialog {...dialogProps} />
 *   </>
 * )
 */
export function useConfirmDialog() {
  const [state, setState] = useState<ConfirmDialogState>({
    open: false,
    title: '',
    onConfirm: () => {},
    onCancel: () => {},
  })

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setState({
        ...options,
        open: true,
        onConfirm: () => {
          setState(s => ({ ...s, open: false }))
          resolve(true)
        },
        onCancel: () => {
          setState(s => ({ ...s, open: false }))
          resolve(false)
        },
      })
    })
  }, [])

  return { dialogProps: state, confirm }
}
