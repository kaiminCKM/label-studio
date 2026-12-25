import { useEffect, useRef, useState } from "react";
import { IconChevronRight } from "@humansignal/icons";
import { Button } from "@humansignal/ui";

export const AccountSubmenu = ({ label, children }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <li
      ref={containerRef}
      className="lsf-account-menu-submenu"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Button
        type="button"
        variant="neutral"
        look="ghost"
        className="lsf-main-menu__item lsf-account-menu-submenu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        trailing={<IconChevronRight className="lsf-account-menu-submenu__chevron" aria-hidden="true" />}
      >
        {label}
      </Button>
      {open && (
        <div className="lsf-account-menu-submenu__panel" role="menu" aria-label={label}>
          {children}
        </div>
      )}
    </li>
  );
};
