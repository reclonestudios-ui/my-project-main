import { useSortable, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Plus, Pencil, ArrowLeftRight, Trash2, ArrowLeft, ArrowRight } from "lucide-react";
import { useKanban } from "../store/kanban";
import { TaskCard } from "./TaskCard";
import type { Column } from "../types";
import { cn } from "../lib/cn";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";

function analyze(text: string) {
  const t = text.toLowerCase();
  const tags: string[] = [];
  let priority: "Low" | "Medium" | "High" = "Medium";
  if (t.includes("bug")) tags.push("Bug");
  if (t.includes("feature") || t.includes("feat")) tags.push("Feature");
  if (t.includes("urgent") || t.includes("asap")) priority = "High";
  return { tags, priority };
}

export function ColumnView({ column, openTask, index, query }: { column: Column; openTask: (id: string) => void; index?: number; query?: string }) {
  const tasks = useKanban(useShallow(s => column.taskIds.map(id => s.tasks[id]).filter(Boolean)));
  const filtered = (query ? tasks.filter(t => (t.content.toLowerCase().includes(query.toLowerCase()) || t.tags.some(x => x.toLowerCase().includes(query.toLowerCase())))) : tasks);
  const addTask = useKanban(s => s.addTask);
  const renameColumn = useKanban(s => s.renameColumn);
  const removeColumn = useKanban(s => s.removeColumn);
  const { setNodeRef, attributes, listeners, transform, transition } = useSortable({ id: column.id, data: { type: "COLUMN", column } });
  const { setNodeRef: setDropRef } = useDroppable({ id: column.id });

  const [titleEditing, setTitleEditing] = useState(false);
  const [quick, setQuick] = useState("");

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="w-80 shrink-0"
      {...attributes}
      {...listeners}
    >
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3">
        <div className="mb-3 flex items-center justify-between">
          {titleEditing ? (
            <input
              autoFocus
              defaultValue={column.title}
              onBlur={(e) => { renameColumn(column.id, e.target.value || column.title); setTitleEditing(false); }}
              className="w-full bg-transparent text-sm font-semibold outline-none"
            />
          ) : (
            <div className="flex items-center justify-between w-full">
              <button className="text-sm font-semibold flex items-center gap-2" onClick={() => setTitleEditing(true)}>
                <span className="inline-flex h-2 w-2 rounded-full" style={{ backgroundColor: ["#60a5fa", "#a78bfa", "#22c55e", "#f59e0b", "#ef4444"][((index ?? 0) % 5)] }} />
                <span>{column.title}</span>
                <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">{filtered.length}</span>
                <Pencil className="h-3.5 w-3.5 text-zinc-500" />
              </button>
              <div className="flex items-center gap-1 text-zinc-500">
                <ArrowLeft className="h-3.5 w-3.5" />
                <ArrowRight className="h-3.5 w-3.5" />
                <button onClick={() => removeColumn(column.id)} className="hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          )}
        </div>

        <div ref={setDropRef} className="space-y-2">
          <SortableContext items={filtered.map(t => t.id)} strategy={verticalListSortingStrategy}>
            {filtered.map(t => <TaskCard key={t.id} task={t} onOpen={openTask} />)}
          </SortableContext>
        </div>

        <div className="mt-3">
          <div className="rounded-lg border border-dashed border-zinc-700 p-2">
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-zinc-400" />
              <input
                value={quick}
                onChange={e => setQuick(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && quick.trim().length) {
                    const meta = analyze(quick);
                    addTask(column.id, quick.trim(), meta);
                    setQuick("");
                  }
                }}
                placeholder="Add Task"
                className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-500"
              />
            </div>
          </div>
          <button className="mt-2 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-xs text-zinc-400">Templates</button>
        </div>
      </div>
    </div>
  );
}