import Link from "next/link";

export function HostelloBrand({ className }: { className: string }) {
  return (
    <Link className={className} href="/" aria-label="hostello home">
      <span className="font-[Bai_Jamjuree] text-[48px] font-bold leading-none tracking-[-0.02em]">
        hostello
      </span>
    </Link>
  );
}
