"use client";

import { Slide, ToastContainer } from "react-toastify";

/** Container do React Toastify. Dispare avisos com `toast.success/error/info/warning` de "react-toastify". */
export function Toaster() {
  return (
    <ToastContainer
      position="top-right"
      autoClose={3000}
      hideProgressBar
      closeOnClick
      pauseOnFocusLoss={false}
      newestOnTop
      limit={3}
      theme="dark"
      transition={Slide}
      toastClassName="!rounded-xl !bg-black !text-sm !font-semibold !text-white !font-[family-name:var(--font-jakarta)]"
    />
  );
}
