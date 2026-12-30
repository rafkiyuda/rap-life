import { Mascot, type MascotName } from "./Mascot";

export function PageHeader({
  mascot,
  kicker,
  title,
  children,
}: {
  mascot: MascotName;
  kicker?: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex items-center gap-3 pt-2">
      <Mascot name={mascot} size={56} />
      <div className="min-w-0 flex-1">
        {kicker && <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">{kicker}</p>}
        <h1 className="truncate text-2xl font-black tracking-tight">{title}</h1>
      </div>
      {children}
    </header>
  );
}
