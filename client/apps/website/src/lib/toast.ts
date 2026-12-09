import { toast, type ExternalToast } from 'sonner'

export const showToast = {
  success: (message: string, options?: ExternalToast) => {
    return toast.success(message, {
      duration: 3500,
      ...options,
    })
  },

  error: (message: string, options?: ExternalToast) => {
    return toast.error(message, {
      duration: 4500,
      ...options,
    })
  },

  info: (message: string, options?: ExternalToast) => {
    return toast.info(message, {
      duration: 3500,
      ...options,
    })
  },

  loading: (message: string, options?: ExternalToast) => {
    return toast.loading(message, {
      duration: 6000,
      ...options,
    })
  },

  dismiss: (toastId?: string | number) => {
    toast.dismiss(toastId)
  },
}

export default showToast
