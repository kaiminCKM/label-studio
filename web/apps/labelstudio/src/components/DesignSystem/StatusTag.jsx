const TONE_CLASSES = {
  success: "border-positive-border-subtler bg-positive-background text-positive-content",
  processing: "border-primary-border-subtler bg-primary-background text-primary-content",
  pending: "border-neutral-border-subtler bg-neutral-surface text-neutral-content-subtle",
  error: "border-negative-border-subtler bg-negative-background text-negative-content",
  warning: "border-warning-border-subtler bg-warning-background text-warning-content",
};

export const STATUS_TAG_TONES = Object.keys(TONE_CLASSES);

export const StatusTag = ({ tone = "pending", label, children, className = "", ...rest }) => {
  const toneClasses = TONE_CLASSES[tone] ?? TONE_CLASSES.pending;
  const content = label ?? children;

  return (
    <span
      className={`inline-flex items-center rounded-smallest border px-tight py-tightest text-label-small font-medium leading-label-small ${toneClasses} ${className}`}
      data-tone={tone}
      {...rest}
    >
      {content}
    </span>
  );
};
