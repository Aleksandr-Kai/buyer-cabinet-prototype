import type { Order } from '../api/schemas'

type Step = Order['stage']['steps'][number]

function Marker({ step, index }: { step: Step; index: number }) {
  if (step.state === 'done') {
    return (
      <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    )
  }
  const current = step.state === 'current'
  return (
    <span
      className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold ${
        current
          ? 'border-blue-600 bg-white text-blue-700 ring-4 ring-blue-100'
          : 'border-slate-300 bg-white text-slate-500'
      }`}
    >
      {index + 1}
    </span>
  )
}

const STATE_LABEL: Record<Step['state'], string> = {
  done: 'пройден',
  current: 'текущий этап',
  upcoming: 'впереди',
}

export default function StatusStepper({ steps }: { steps: Step[] }) {
  return (
    <nav aria-label="Этапы обработки заявки">
      <ol className="flex flex-col md:flex-row">
        {steps.map((step, index) => {
          const last = index === steps.length - 1
          const lineDone = step.state === 'done'
          return (
            <li
              key={step.code}
              aria-current={step.state === 'current' ? 'step' : undefined}
              className={`relative flex gap-3 md:flex-1 md:flex-col md:items-center md:text-center ${
                last ? '' : 'pb-6 md:pb-0'
              }`}
            >
              {!last && (
                <span
                  aria-hidden="true"
                  className={`absolute top-8 bottom-0 left-4 w-0.5 -translate-x-1/2 md:top-4 md:bottom-auto md:left-1/2 md:h-0.5 md:w-full md:translate-x-0 md:-translate-y-1/2 ${
                    lineDone ? 'bg-blue-600' : 'bg-slate-200'
                  }`}
                />
              )}
              <Marker step={step} index={index} />
              <div className="pt-1 md:pt-0 md:px-1">
                <p
                  className={`text-sm leading-snug ${
                    step.state === 'current'
                      ? 'font-semibold text-slate-900'
                      : step.state === 'done'
                        ? 'font-medium text-slate-800'
                        : 'text-slate-600'
                  }`}
                >
                  {step.title}
                </p>
                <p className="sr-only">{STATE_LABEL[step.state]}</p>
                {step.note && (
                  <p className="mt-1 text-xs leading-snug text-slate-600 md:mx-auto md:max-w-[11rem]">
                    {step.note}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
