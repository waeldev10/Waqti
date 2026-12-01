import { useEffect, useRef } from 'react'
import { Bell, HelpCircle, MapPin, Moon, Palette, Play, Timer, WifiOff, X } from 'lucide-react'

interface AboutDialogProps {
  open: boolean
  onClose: () => void
}

const guideSteps = [
  {
    icon: Play,
    title: 'ابدأ جلسة التركيز وتحكم بها',
    description: 'من بطاقة المؤقت اضغط «ابدأ التركيز». لإيقاف الجلسة اضغط «إيقاف مؤقت» ثم أكد الإيقاف، وللمتابعة اضغط «متابعة». زر «إعادة تعيين» يعيد الجلسة الحالية إلى بدايتها بعد التأكيد.',
  },
  {
    icon: Timer,
    title: 'اضبط جلسات العمل والاستراحة',
    description: 'يتنقل المؤقت بين التركيز والراحة القصيرة، ويبدأ راحة طويلة بعد عدد الجلسات الذي تحدده. افتح الإعدادات ثم قسم «المؤقت» لتغيير مدة التركيز والاستراحات وعدد الجلسات والمجموعات. تطبق التغييرات على الجلسات القادمة.',
  },
  {
    icon: MapPin,
    title: 'حدد موقع مواقيت الصلاة',
    description: 'في قسم «مواقيت الصلاة» اختر «استخدم موقعي» أو افتح الإعدادات ثم «الصلاة والموقع» لاختيار الدولة والمدينة يدويًا. يعرض القسم الصلاة القادمة ومواقيت اليوم؛ اضغط عنوانه لطيه أو فتحه.',
  },
  {
    icon: Bell,
    title: 'فعّل تذكيرات الصلاة',
    description: 'من الإعدادات افتح «الصلاة والموقع»، واضبط مدة التنبيه ثم فعّل إشعارات الصلاة. وافق على إذن الإشعارات الذي يطلبه المتصفح. يحتاج التطبيق إلى بقاء الصفحة مفتوحة لمتابعة مواعيد التنبيه.',
  },
  {
    icon: Palette,
    title: 'خصص المظهر',
    description: 'افتح الإعدادات ثم «المظهر» للتبديل بين الوضع النهاري والليلي. اختر لونًا جاهزًا أو استخدم منتقي اللون لاختيار لونك، ويتغير لون الشعار مع لون الواجهة.',
  },
  {
    icon: WifiOff,
    title: 'استخدم وقتي دون اتصال',
    description: 'المؤقت وإعداداتك يعملان محليًا ويحفظهما التطبيق على هذا الجهاز. عند انقطاع الإنترنت تبقى المواقيت المحفوظة متاحة، ويحدّث التطبيق بيانات الصلاة عند عودة الاتصال.',
  },
]

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const dialogRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    const previouslyFocused = document.activeElement as HTMLElement | null
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])') ?? [])
      if (!items.length) return
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault()
        items[items.length - 1].focus()
      } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
        event.preventDefault()
        items[0].focus()
      }
    }
    const frame = window.requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus())
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      window.cancelAnimationFrame(frame)
      previouslyFocused?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-[rgb(9_21_16_/_58%)] p-[18px] backdrop-blur-[3px] max-[390px]:p-[10px]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section ref={dialogRef} className="max-h-[min(760px,92vh)] w-full max-w-[600px] overflow-auto overscroll-contain rounded-[24px] border border-border bg-surface text-text shadow-none max-[680px]:max-h-[calc(100dvh-24px)] max-[680px]:rounded-[20px]" role="dialog" aria-modal="true" aria-labelledby="about-title" aria-describedby="about-description">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-surface px-5 py-4 sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand/20 bg-brand-soft text-brand" aria-hidden="true"><HelpCircle size={19} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-lg font-extrabold text-text" id="about-title">كيفية استخدام وقتي</h2>
            <p className="m-0 mt-0.5 text-xs text-text-muted">دليل سريع للمؤقت ومواقيت الصلاة والإعدادات</p>
          </div>
          <button type="button" className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-transparent text-text-secondary transition-colors hover:border-border hover:bg-surface-2 hover:text-brand focus-visible:outline-3 focus-visible:outline-focus" onClick={onClose} aria-label="إغلاق دليل الاستخدام">
            <X size={21} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="rounded-2xl border border-brand/20 bg-brand-soft p-4 sm:p-5">
            <p className="m-0 text-sm leading-7 text-text-secondary" id="about-description">
              وقتي يجمع مؤقت بومودورو ومواقيت الصلاة لمساعدتك على تنظيم يومك بين التركيز والراحة والعبادة. اتبع الخطوات التالية للبدء.
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {guideSteps.map(({ icon: Icon, title, description }, index) => (
              <article className="rounded-2xl border border-border bg-surface p-4" key={title}>
                <div className="mb-2.5 flex items-center gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand" aria-hidden="true"><Icon size={16} /></span>
                  <h3 className="m-0 flex-1 text-sm font-bold text-text">{title}</h3>
                  <span className="text-[.68rem] font-bold tabular-nums text-text-muted" aria-label={'الخطوة ' + (index + 1)}>{String(index + 1).padStart(2, '0')}</span>
                </div>
                <p className="m-0 text-xs leading-6 text-text-secondary">{description}</p>
              </article>
            ))}
          </div>

          <div className="flex items-start gap-2 border-t border-border pt-3 text-xs leading-6 text-text-muted">
            <Moon size={15} className="mt-1 shrink-0 text-brand" aria-hidden="true" />
            <p className="m-0">إعداداتك محفوظة على هذا الجهاز، ويمكنك فتح هذا الدليل مجددًا من أيقونة المساعدة في أعلى التطبيق.</p>
          </div>
        </div>
      </section>
    </div>
  )
}