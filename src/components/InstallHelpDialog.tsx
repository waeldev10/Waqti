import { useEffect, useRef } from 'react'
import { Download, MonitorDown, Smartphone, X } from 'lucide-react'

interface InstallHelpDialogProps {
  open: boolean
  onClose: () => void
}

export function InstallHelpDialog({ open, onClose }: InstallHelpDialogProps) {
  const dialogRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement as HTMLElement | null
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button') ?? [])
      if (!buttons.length) return
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1)?.focus() }
      else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0].focus() }
    }
    const frame = requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus())
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-[rgb(9_21_16_/_58%)] p-4 backdrop-blur-[3px]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section ref={dialogRef} className="max-h-[min(620px,92vh)] w-full max-w-[520px] overflow-auto rounded-[22px] border border-border bg-surface text-text" role="dialog" aria-modal="true" aria-labelledby="install-help-title" aria-describedby="install-help-description">
        <header className="sticky top-0 flex items-center gap-3 border-b border-border bg-surface px-5 py-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand" aria-hidden="true"><Download size={19} /></span>
          <div className="min-w-0 flex-1">
            <h2 id="install-help-title" className="m-0 text-base font-extrabold">تثبيت تطبيق وقتي</h2>
            <p className="m-0 mt-1 text-xs text-text-muted">افتحه من شاشتك الرئيسية واستخدمه دون اتصال</p>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-xl border border-transparent text-text-secondary hover:border-border hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-focus" onClick={onClose} aria-label="إغلاق"><X size={21} strokeWidth={1.8} /></button>
        </header>
        <div className="flex flex-col gap-3 p-5" id="install-help-description">
          <p className="m-0 rounded-xl border border-brand/20 bg-brand-soft p-3 text-sm leading-6 text-text-secondary">إذا لم يعرض المتصفح نافذة تثبيت تلقائية، أضف وقتي من قائمة المتصفح أو زر المشاركة</p>
          <article className="flex gap-3 rounded-xl border border-border p-4">
            <Smartphone className="mt-0.5 shrink-0 text-brand" size={19} aria-hidden="true" />
            <div><h3 className="m-0 text-sm font-bold">Android و Chrome</h3><p className="m-0 mt-1 text-xs leading-6 text-text-secondary">من قائمة Chrome اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»، ثم أكد الإضافة</p></div>
          </article>
          <article className="flex gap-3 rounded-xl border border-border p-4">
            <Smartphone className="mt-0.5 shrink-0 text-brand" size={19} aria-hidden="true" />
            <div><h3 className="m-0 text-sm font-bold">iPhone و iPad</h3><p className="m-0 mt-1 text-xs leading-6 text-text-secondary">افتح الموقع في Safari، اضغط «مشاركة»، ثم «إضافة إلى الشاشة الرئيسية» وأكد</p></div>
          </article>
          <article className="flex gap-3 rounded-xl border border-border p-4">
            <MonitorDown className="mt-0.5 shrink-0 text-brand" size={19} aria-hidden="true" />
            <div><h3 className="m-0 text-sm font-bold">الكمبيوتر</h3><p className="m-0 mt-1 text-xs leading-6 text-text-secondary">في Chrome أو Edge استخدم أيقونة التثبيت في شريط العنوان أو خيار «تثبيت وقتي» من قائمة المتصفح قد لا تتوفر نافذة تثبيت مباشرة في بعض المتصفحات</p></div>
          </article>
          <p className="m-0 border-t border-border pt-3 text-xs leading-6 text-text-muted">للاستخدام دون اتصال، ثبت وقتي وافتحه مرة أثناء الاتصال حتى يحفظ التطبيق ملفاته وتسجيلاته الصوتية</p>
        </div>
      </section>
    </div>
  )
}
