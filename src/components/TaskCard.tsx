import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Trash2 } from "lucide-react";
import { useKanban } from "../store/kanban";
import type { Task } from "../types";
import { cn } from "../lib/cn";

export function TaskCard({ task, onOpen }: { task: Task; onOpen: (id: string) => void }) {
  const deleteTask = useKanban(s => s.deleteTask);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: "TASK", task, columnId: task.columnId },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative rounded-xl border border-zinc-800 bg-zinc-900/80 p-3 shadow-sm transition",
        "hover:border-zinc-700 hover:bg-zinc-800/60",
        isDragging && "opacity-80 ring-1 ring-violet-500/50"
      )}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(task.id)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-sm leading-tight">
          {task.tags?.[0] && (
            <span className="mb-1 inline-flex rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300">{task.tags[0]}</span>
          )}
          <div>{task.content}</div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); deleteTask(task.id); }}
          className="opacity-0 group-hover:opacity-100 transition text-zinc-400 hover:text-red-400"
          title="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {(task.tags || []).map(tag => (
          <span key={tag} className="text-[11px] rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-zinc-300">{tag}</span>
        ))}
        <span className={cn(
          "ml-auto text-[11px] rounded-md px-2 py-0.5",
          task.priority === "High" && "bg-red-500/20 text-red-400 border border-red-500/30",
          task.priority === "Medium" && "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30",
          task.priority === "Low" && "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
        )}>
          {task.priority}
        </span>
      </div>
    </div>
  );
}