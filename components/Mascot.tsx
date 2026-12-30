"use client";

import { useState } from "react";

/**
 * Slot buat ikon hewan kamu. Taruh PNG (latar transparan, sekitar 256px) di
 * public/mascots/<nama>.png, misal public/mascots/cat.png. Kalau file-nya belum
 * ada, yang muncul lingkaran abu-abu bergaris putus-putus.
 */
export type MascotName = "cat" | "bunny" | "bear" | "hamster" | "panda" | "penguin" | "owl" | "fox";

const LABEL: Record<MascotName, string> = {
  cat: "kucing",
  bunny: "kelinci",
  bear: "beruang",
  hamster: "hamster",
  panda: "panda",
  penguin: "penguin",
  owl: "burung hantu",
  fox: "rubah",
};

export function Mascot({ name, size = 48, className = "" }: { name: MascotName; size?: number; className?: string }) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <span
        aria-hidden
        title={`slot ikon ${LABEL[name]}: public/mascots/${name}.png`}
        className={`inline-grid shrink-0 place-items-center rounded-full border-2 border-dashed border-neutral-400 bg-neutral-100 font-black uppercase text-neutral-400 ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.38 }}
      >
        {name[0]}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/mascots/${name}.png`}
      alt=""
      width={size}
      height={size}
      onError={() => setMissing(true)}
      className={`shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
