import React from 'react';

export default function CheckoutStepper({
  orderType = 'delivery', // 'delivery' أو 'pickup'
  currentStep = 1, // يبدأ من 1
  onStepClick,
}) {
  const steps =
    orderType === 'pickup'
      ? [
          { id: 1, label: 'المنتجات', icon: '🛍️' },
          { id: 2, label: 'الاستلام', icon: '🏪' },
          { id: 3, label: 'الدفع', icon: '💳' },
        ]
      : [
          { id: 1, label: 'المنتجات', icon: '🛍️' },
          { id: 2, label: 'الموقع', icon: '📍' },
          { id: 3, label: 'التوصيل', icon: '🛵' },
          { id: 4, label: 'الدفع', icon: '💳' },
        ];

  return (
    <div
      dir="rtl"
      className="w-full bg-[#121212] border border-[#D4A417]/25 rounded-2xl px-3 py-3.5 shadow-lg select-none"
    >
      <div className="relative flex items-start justify-between">
        {steps.map((step, index) => {
          const isCompleted = step.id < currentStep;
          const isActive = step.id === currentStep;
          const isLast = index === steps.length - 1;

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => onStepClick && onStepClick(step.id)}
                className="group flex flex-col items-center gap-1.5 relative z-10 min-w-[60px] focus:outline-none"
              >
                <div
                  className={[
                    'w-10 h-10 rounded-full flex items-center justify-center text-sm font-extrabold transition-all duration-200 border',
                    isActive
                      ? 'bg-[#D4A417] text-[#0b0b0b] border-[#F0C84B] scale-105 shadow-[0_0_15px_rgba(212,164,23,0.45)]'
                      : isCompleted
                      ? 'bg-[#D4A417]/20 text-[#D4A417] border-[#D4A417]/60'
                      : 'bg-[#1c1c1c] text-neutral-400 border-neutral-700',
                  ].join(' ')}
                >
                  {isCompleted ? '✓' : <span>{step.icon}</span>}
                </div>

                <span
                  className={[
                    'text-[11px] sm:text-xs font-bold leading-tight text-center transition-colors',
                    isActive
                      ? 'text-[#F0C84B]'
                      : isCompleted
                      ? 'text-neutral-200'
                      : 'text-neutral-500',
                  ].join(' ')}
                >
                  {step.label}
                </span>
              </button>

              {!isLast && (
                <div className="flex-1 h-[2px] mt-5 mx-1 rounded-full overflow-hidden bg-neutral-800">
                  <div
                    className={[
                      'h-full transition-all duration-300',
                      step.id < currentStep ? 'w-full bg-[#D4A417]' : 'w-0 bg-[#D4A417]',
                    ].join(' ')}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

