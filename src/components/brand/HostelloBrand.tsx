import Link from "next/link";

export function HostelloBrand({
  className,
  size = "default",
}: {
  className: string;
  /** "compact" is the phone size, used where there is no site header. */
  size?: "default" | "compact";
}) {
  return (
    <Link className={className} href="/" aria-label="hostello home">
      <span
        className={`font-[Bai_Jamjuree] ${size === "compact" ? "text-[30px]" : "text-[48px]"} font-bold leading-none tracking-[-0.02em]`}
      >
        hostello
      </span>
    </Link>
  );
}
