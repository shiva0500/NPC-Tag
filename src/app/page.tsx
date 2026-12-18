export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold tracking-tight">One card. Every identity.</h1>
      <p style={{ color: "var(--muted)" }}>Platform scaffold is running. Try the demo cards:</p>
      <a className="underline" href="/c/demo">/c/demo</a>
      <a className="underline" href="/c/demo-freelance">/c/demo-freelance</a>
    </main>
  );
}
