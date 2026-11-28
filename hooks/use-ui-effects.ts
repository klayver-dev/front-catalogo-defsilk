import { useEffect, type RefObject } from "react";

/** Header some ao rolar para baixo e volta ao rolar para cima (comportamento original). */
export function useAutoHideHeader(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let last = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const h = el.offsetHeight;
        if (y > last + 4 && y > h) el.classList.add("is-hidden");
        else if (y < last - 4 || y <= h) el.classList.remove("is-hidden");
        el.classList.toggle("is-scrolled", y > 4);
        document.body.classList.toggle("header-hidden", el.classList.contains("is-hidden"));
        last = y;
        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.body.classList.remove("header-hidden");
    };
  }, [ref]);
}

/** Trava a rolagem da página enquanto uma gaveta/modal estiver aberta. */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    document.body.classList.add("no-scroll");
    return () => document.body.classList.remove("no-scroll");
  }, [locked]);
}
