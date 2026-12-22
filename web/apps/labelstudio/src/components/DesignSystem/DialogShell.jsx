import { ModalWindow } from "@humansignal/ui";

export const DialogShell = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  footerMeta,
  size = "medium",
  placement = "center",
  className = "",
  bodyClassName = "",
  footerClassName = "",
  ...rest
}) => (
  <ModalWindow
    open={open}
    onOpenChange={onOpenChange}
    title={title}
    description={description}
    footer={footer}
    footerMeta={footerMeta}
    size={size}
    placement={placement}
    className={`rounded-8 border border-component-modal-border bg-component-modal-surface ${className}`}
    bodyClassName={`flex flex-col gap-tight text-body-medium leading-body-medium text-neutral-content ${bodyClassName}`}
    footerClassName={`border-component-modal-border bg-component-modal-surface ${footerClassName}`}
    {...rest}
  >
    {children}
  </ModalWindow>
);
