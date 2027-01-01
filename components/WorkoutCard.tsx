import { CheckItem } from "./CheckItem";
import { PreviewItem } from "./PreviewItem";
import { Mascot } from "./Mascot";
import { toggleExercise } from "@/app/actions";
import { HARI_PENDEK, daysBetween, dayName } from "@/lib/date";
import type { Exercise } from "@/lib/types";

type TodayExercise = Exercise & { done: boolean };

function setsReps(e: Exercise) {
  return [e.sets ? `${e.sets} set` : null, e.reps].filter(Boolean).join(" x ");
}

/** Checklist latihan hari ini. Di hari libur nampilin kapan latihan berikutnya. */
export function WorkoutCard({
  date,
  today,
  all,
  next,
  title = "Latihan",
  preview = false,
  dayWord = "Hari ini",
}: {
  date: string;
  today: TodayExercise[];
  all: Exercise[];
  next: string | null;
  title?: string;
  /** Mode intip hari lain: cuma ditampilin, nggak bisa dicentang. */
  preview?: boolean;
  /** Sebutan harinya, misal "Hari ini" atau "Besok". */
  dayWord?: string;
}) {
  const done = today.filter((e) => e.done).length;

  if (!today.length) {
    const gap = next ? daysBetween(date, next) : null;
    return (
      <section className="card-soft space-y-3">
        <h2 className="section-title">
          <Mascot name="bear" size={32} /> {title}
          <span className="chip ml-auto">libur</span>
        </h2>
        <p className="text-sm">
          {dayWord} libur latihan.
          {next && (
            <>
              {" "}Latihan berikutnya <b>{gap === 1 && !preview ? "besok" : dayName(next)}</b>.
            </>
          )}
        </p>
        {all.length > 0 ? (
          <ul className="space-y-1 rounded-2xl bg-white p-3 text-sm">
            {all.map((e) => (
              <li key={e.id} className="flex justify-between gap-2">
                <span className="font-semibold">{e.name}</span>
                <span className="text-right text-neutral-500">
                  {setsReps(e)}
                  {setsReps(e) ? " · " : ""}
                  {e.days.map((d) => HARI_PENDEK[d]).join(", ")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">Belum ada gerakan. Tambahin di menu Atur.</p>
        )}
      </section>
    );
  }

  return (
    <section className="card space-y-2">
      <h2 className="section-title">
        <Mascot name="bear" size={32} /> {title}
        <span className="chip ml-auto">{preview ? `${today.length} gerakan` : `${done}/${today.length}`}</span>
      </h2>
      {today.map((e) =>
        preview ? (
          <PreviewItem key={e.id} label={e.name} sub={setsReps(e)} />
        ) : (
        <CheckItem
          key={e.id}
          label={e.name}
          sub={setsReps(e)}
          checked={e.done}
          action={toggleExercise.bind(null, e.id, date)}
        />
        ),
      )}
      {!preview && done === today.length && <p className="pt-1 text-center text-sm font-bold">Latihan hari ini kelar. Mantap!</p>}
    </section>
  );
}
