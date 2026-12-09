export interface ToastNotice {
  message: string;
  tone: 'success' | 'error';
}

export interface ToastProps {
  notice: ToastNotice | undefined;
}
