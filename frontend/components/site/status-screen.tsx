type StatusScreenProps = {
  title: string;
  message: string;
  eyebrow?: string;
};

export function StatusScreen({ title, message, eyebrow }: StatusScreenProps) {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-slate-50 px-6 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {eyebrow ? (
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">{eyebrow}</p>
        ) : null}
        <h1 className="mt-3 text-3xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-3 text-base leading-7 text-slate-600">{message}</p>
      </div>
    </main>
  );
}
