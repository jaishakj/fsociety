export function AmbientGlow() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background: "radial-gradient(circle, rgba(255, 118, 28, 0.28) 0%, rgba(196, 40, 8, 0.14) 55%, transparent 75%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1/4 top-1/2 h-[320px] w-[320px] rounded-full blur-3xl"
        style={{
          background: "radial-gradient(circle, rgba(214, 58, 12, 0.18) 0%, transparent 70%)",
        }}
      />
    </>
  );
}
