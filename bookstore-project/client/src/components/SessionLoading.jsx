// Shown while the app asks the server whether someone is logged in (a moment on page load).
export default function SessionLoading() {
  return (
    <div role="status" className="flex justify-center py-24">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand" />
      <span className="sr-only">Checking your login…</span>
    </div>
  );
}
