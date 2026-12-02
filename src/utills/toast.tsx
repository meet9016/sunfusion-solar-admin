import React from 'react';
import { toast as sonnerToast, type ExternalToast } from 'sonner';
import { CheckCircle2, XCircle, AlertTriangle, Info, Loader2, X } from 'lucide-react';

type ToastId = string | number;
type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'loading';

type LegacyUpdateOptions = {
  render?: React.ReactNode;
  type?: 'success' | 'error' | 'warning' | 'info' | 'default';
  isLoading?: boolean;
  autoClose?: number | false;
  duration?: number;
};

type ToastOptions = ExternalToast & {
  autoClose?: number | false;
};

const VARIANT_CONFIG: Record<
  ToastVariant,
  {
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBar: string;
    iconBox: string;
    titleColor: string;
    progressColor: string;
    spin?: boolean;
  }
> = {
  success: {
    title: 'Success',
    icon: CheckCircle2,
    accentBar: 'bg-emerald-500',
    iconBox: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20',
    titleColor: 'text-emerald-700',
    progressColor: 'bg-emerald-500',
  },
  error: {
    title: 'Error',
    icon: XCircle,
    accentBar: 'bg-rose-500',
    iconBox: 'bg-rose-50 text-rose-600 ring-1 ring-rose-500/20',
    titleColor: 'text-rose-700',
    progressColor: 'bg-rose-500',
  },
  warning: {
    title: 'Warning',
    icon: AlertTriangle,
    accentBar: 'bg-amber-500',
    iconBox: 'bg-amber-50 text-amber-600 ring-1 ring-amber-500/25',
    titleColor: 'text-amber-700',
    progressColor: 'bg-amber-500',
  },
  info: {
    title: 'Notice',
    icon: Info,
    accentBar: 'bg-[#502486]',
    iconBox: 'bg-[#502486]/10 text-[#502486] ring-1 ring-[#502486]/20',
    titleColor: 'text-[#502486]',
    progressColor: 'bg-[#502486]',
  },
  loading: {
    title: 'Processing',
    icon: Loader2,
    accentBar: 'bg-[#502486]',
    iconBox: 'bg-[#502486]/10 text-[#502486] ring-1 ring-[#502486]/20',
    titleColor: 'text-[#502486]',
    progressColor: 'bg-[#502486]',
    spin: true,
  },
};

function ToastCard({
  id,
  variant,
  message,
  duration,
}: {
  id: ToastId;
  variant: ToastVariant;
  message: React.ReactNode;
  duration: number;
}) {
  const cfg = VARIANT_CONFIG[variant];
  const Icon = cfg.icon;
  const showProgress = Number.isFinite(duration) && duration > 0 && variant !== 'loading';

  return (
    <div className="pointer-events-auto relative w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_14px_34px_-8px_rgba(15,23,42,0.18),0_4px_12px_-4px_rgba(15,23,42,0.08)]">
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${cfg.accentBar}`} />

      <div className="flex items-start gap-3 pl-4 pr-3 py-3">
        <div
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.iconBox}`}
        >
          <Icon className={`h-4 w-4 ${cfg.spin ? 'animate-spin' : ''}`} />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <div className={`text-[11px] font-bold uppercase tracking-wider leading-none ${cfg.titleColor}`}>
            {cfg.title}
          </div>
          <div className="mt-1 text-[13px] font-medium leading-snug text-slate-700 break-words">
            {message}
          </div>
        </div>

        <button
          type="button"
          aria-label="Close notification"
          onClick={() => sonnerToast.dismiss(id)}
          className="mt-0.5 shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {showProgress && (
        <div className="h-[2.5px] w-full bg-slate-100">
          <div
            key={`${String(id)}-${variant}`}
            className={`h-full origin-left ${cfg.progressColor}`}
            style={{
              animation: `toastProgress ${duration}ms linear forwards`,
            }}
          />
        </div>
      )}
    </div>
  );
}

const DEFAULT_DURATION = 3500;

function normalizeOptions(options?: ToastOptions, fallbackDuration = DEFAULT_DURATION): ExternalToast {
  if (!options) return { duration: fallbackDuration };
  const { autoClose, ...rest } = options;
  if (rest.duration === undefined) {
    rest.duration = autoClose === false ? Infinity : autoClose ?? fallbackDuration;
  }
  return rest;
}

function showCustomToast(variant: ToastVariant, message: React.ReactNode, options?: ToastOptions): ToastId {
  const defaultDur = variant === 'loading' ? Infinity : DEFAULT_DURATION;
  const normalized = normalizeOptions(options, defaultDur);
  const duration = typeof normalized.duration === 'number' ? normalized.duration : defaultDur;

  return sonnerToast.custom(
    (id) => <ToastCard id={id} variant={variant} message={message} duration={duration} />,
    normalized
  );
}

export const toast = {
  success(message: React.ReactNode, options?: ToastOptions): ToastId {
    return showCustomToast('success', message, options);
  },
  error(message: React.ReactNode, options?: ToastOptions): ToastId {
    return showCustomToast('error', message, options);
  },
  warning(message: React.ReactNode, options?: ToastOptions): ToastId {
    return showCustomToast('warning', message, options);
  },
  warn(message: React.ReactNode, options?: ToastOptions): ToastId {
    return showCustomToast('warning', message, options);
  },
  info(message: React.ReactNode, options?: ToastOptions): ToastId {
    return showCustomToast('info', message, options);
  },
  loading(message: React.ReactNode, options?: ToastOptions): ToastId {
    return showCustomToast('loading', message, options);
  },
  dismiss(id?: ToastId) {
    return sonnerToast.dismiss(id);
  },
  update(id: ToastId, options: LegacyUpdateOptions) {
    const duration =
      options.duration ??
      (options.autoClose === false ? Infinity : options.autoClose ?? DEFAULT_DURATION);
    const message = options.render ?? '';

    let variant: ToastVariant = 'info';
    if (options.isLoading) {
      variant = 'loading';
    } else if (
      options.type === 'success' ||
      options.type === 'error' ||
      options.type === 'warning' ||
      options.type === 'info'
    ) {
      variant = options.type;
    }

    return showCustomToast(variant, message, { id, duration });
  },
};

export default toast;
