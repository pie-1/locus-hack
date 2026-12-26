export default function Button({ children, variant = "primary", size = "md", loading, className = "", ...props }) {
  const base = "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = { sm: "px-4 py-1.5 text-xs", md: "px-5 py-2.5 text-sm", lg: "px-6 py-3 text-base" };
  const variants = {
    primary: "bg-navy text-white hover:bg-navy-700 shadow-sm",
    leaf: "bg-leaf text-white hover:brightness-105 shadow-sm",
    gold: "bg-gold text-navy hover:brightness-105 shadow-sm",
    outline: "border border-navy/15 text-navy hover:bg-sky-soft",
    ghost: "text-navy hover:bg-sky-soft",
    danger: "bg-crimson text-white hover:brightness-105",
  };
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}