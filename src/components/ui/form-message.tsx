export function FormMessage({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={
        error
          ? "rounded-[var(--radius-md)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
          : "rounded-[var(--radius-md)] border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
      }
    >
      {error ?? success}
    </div>
  );
}
