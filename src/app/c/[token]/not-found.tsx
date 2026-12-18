export default function Unavailable() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-2 p-6 text-center">
      <h1 className="text-2xl font-semibold">This card isn’t available</h1>
      <p style={{ color: "var(--muted)" }}>The link may be mistyped, or the owner has turned this card off.</p>
    </main>
  );
}
