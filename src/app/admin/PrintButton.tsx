"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center rounded-2xl bg-ember px-4 font-extrabold text-white"
    >
      Download PDF report
    </button>
  );
}
