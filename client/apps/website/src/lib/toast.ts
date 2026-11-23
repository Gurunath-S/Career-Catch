import toast, { ToastOptions } from 'react-hot-toast'

const baseToastStyle = {
  borderRadius: '16px',
  background: '#FFFFFF',
  color: '#0F172A',
  fontSize: '13px',
  fontWeight: '600',
  boxShadow: '0 10px 30px -5px rgba(15, 23, 42, 0.12), 0 4px 6px -2px rgba(15, 23, 42, 0.05)+++',
  border: '1px solid #E2E8F0',
  padding: '12px 18px',
  fontFamily: 'var(--font-inter), sans-serif',
}

export const showToast = {
  success: (message: string, options?: ToastOptions) => {
    return toast.success(message, {
      style: baseToastStyle,
      iconTheme: {
        primary: '#059669',
        secondary: '#FFFFFF',
      },
      duration: 3500,
      ...options,
    })
  },

  error: (message: string, options?: ToastOptions) => {
    return toast.error(message, {
      style: baseToastStyle,
      iconTheme: {
        primary: '#E11D48',
        secondary: '#FFFFFF',
      },
      duration: 4500,
      ...options,
    })
  },

  info: (message: string, options?: ToastOptions) => {
    return toast(message, {
      style: baseToastStyle,
      icon: 'ℹ️',
      duration: 3500,
      ...options,
    })
  },

  loading: (message: string, options?: ToastOptions) => {
    return toast.loading(message, {
      style: baseToastStyle,
      duration: 6000,
      ...options,
    })
  },

  dismiss: (toastId?: string) => {
    toast.dismiss(toastId)
  },
}

export default showToast
