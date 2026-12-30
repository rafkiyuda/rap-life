"use client";

import { useState } from "react";
import { CheckItem } from "./CheckItem";
import { deleteTodo, toggleTodo, updateTodo } from "@/app/actions";
import type { Todo } from "@/lib/types";

/** Satu baris to-do: centang, dan tombol edit buat benerin judul, tag, tanggal, jam, catatan. */
export function TodoItem({ todo, sub, tags }: { todo: Todo; sub: string | null; tags: string[] }) {
  const [editing, setEditing] = useState(false);
  const options = [...new Set([...tags, ...(todo.tag ? [todo.tag] : [])])];

  if (!editing) {
    return (
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <CheckItem label={todo.title} sub={sub} checked={todo.done} action={toggleTodo.bind(null, todo.id, todo.done)} />
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-black bg-white text-sm font-black hover:bg-neutral-100"
          aria-label={`Edit ${todo.title}`}
        >
          ✎
        </button>
      </div>
    );
  }

  return (
    <form
      action={async (fd) => {
        await updateTodo(todo.id, fd);
        setEditing(false);
      }}
      className="space-y-2 rounded-2xl border-2 border-black bg-neutral-100 p-3"
    >
      <input name="title" defaultValue={todo.title} className="field" required autoFocus />
      <select name="tag" defaultValue={todo.tag ?? ""} className="field">
        <option value="">tanpa tag</option>
        {options.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="label">Tanggal</span>
          <input name="due_date" type="date" defaultValue={todo.due_date ?? ""} className="field" />
        </label>
        <label className="block">
          <span className="label">Jam</span>
          <input name="due_time" type="time" defaultValue={todo.due_time?.slice(0, 5) ?? ""} className="field" />
        </label>
      </div>
      <input name="notes" defaultValue={todo.notes ?? ""} placeholder="catatan" className="field" />
      <div className="grid grid-cols-3 gap-2">
        <button className="btn col-span-2">Simpan</button>
        <button type="button" onClick={() => setEditing(false)} className="btn-ghost justify-center">
          Batal
        </button>
      </div>
      <button
        type="button"
        onClick={async () => {
          if (confirm(`Hapus "${todo.title}"?`)) await deleteTodo(todo.id);
        }}
        className="w-full rounded-full py-2 text-xs font-bold text-neutral-500 underline"
      >
        hapus to-do ini
      </button>
    </form>
  );
}
