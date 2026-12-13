/** The plain "100": shown at once while the 3D glass one loads, and if WebGL is missing. */
export function CssHundred({ variant }: { variant: "slide" | "hero" }) {
  return (
    <div className={`absolute inset-x-0 flex justify-center ${variant === "hero" ? "inset-y-0 items-center" : "top-[22%]"}`}>
      <span
        className="font-display font-light grad-text"
        style={{
          fontSize: variant === "hero" ? "min(34vw, 300px)" : "calc(var(--u) * 46)",
          letterSpacing: "-0.07em",
          lineHeight: 0.8,
          filter: "drop-shadow(0 0 40px rgb(110 240 200 / 0.35))",
        }}
      >
        100
      </span>
    </div>
  );
}
