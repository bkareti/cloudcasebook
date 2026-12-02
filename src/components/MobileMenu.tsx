"use client";

import { useRef, useState, type ReactNode } from "react";
import { Logo, Wordmark } from "@/components/Logo";

/**
 * Phone and tablet navigation: a menu button that opens the full sidebar navigation in a drawer.
 * Hidden from md up, where the sidebar is always visible. Closes on link tap, Esc, close button or backdrop tap.
 */
export function MobileMenu({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const show = () => {
    dialogRef.current?.showModal();
    document.documentElement.style.overflow = "hidden";
    setOpen(true);
  };
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="md:hidden -ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClose={() => {
          document.documentElement.style.overflow = "";
          setOpen(false);
        }}
        onClick={(e) => {
          // Backdrop tap (the dialog itself) or tapping any link inside closes the drawer.
          const target = e.target as HTMLElement;
          if (target === dialogRef.current || target.closest("a")) close();
        }}
        className="mobile-drawer m-0 h-full max-h-none w-[min(20rem,85vw)] max-w-none bg-transparent p-0 backdrop:bg-slate-950/60 md:hidden"
      >
        <div className="flex h-full flex-col bg-brand-900 text-slate-200 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
          <div className="flex h-14 items-center gap-2.5 border-b border-white/10 px-4">
            <Logo tone="dark" className="h-8 w-8" />
            <Wordmark tone="dark" className="text-base" />
            <button
              type="button"
              onClick={close}
              className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
