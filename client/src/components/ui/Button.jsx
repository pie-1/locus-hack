export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-55 disabled:cursor-not-allowed select-none";
  const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-5 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
  };
  const variants = {
    primary: "bg-gold text-navy hover:brightness-105 shadow-sm hover:shadow-md",
    navy: "bg-navy text-white hover:bg-navy-700 shadow-sm hover:shadow-md",
    ghost: "text-navy hover:bg-navy/5",
    outline: "border border-navy/15 text-navy hover:bg-navy/5",
    danger: "bg-crimson text-white hover:brightness-110",
  };
  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}