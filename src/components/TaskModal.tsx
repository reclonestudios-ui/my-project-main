import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useKanban } from "../store/kanban";
import type { Priority } from "../types";
import { cn } from "../lib/cn";
import { useShallow } from "zustand/react/shallow";

export function TaskModal({ taskId, onClose }: { taskId: string | null; onClose: () => void }) {
  const task = useKanban(s => (taskId ? s.tasks[taskId] : null));
  const columns = useKanban(useShallow(s => {
    const board = s.boards.find(b => b.id === s.activeBoardId);
    return board ? board.columns : [];
  }));
  const updateTask = useKanban(s => s.updateTask);
  const moveTask = useKanban(s => s.moveTask);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {task && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div onClick={onClose} className="absolute inset-0 bg-black/60" />
          <motion.div layout className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-xl">
            <div className="h-32 bg-gradient-to-r from-violet-600/30 to-indigo-600/30" />
            <div className="p-4 sm:p-6 space-y-4">
              <input
                value={task.content}
                onChange={(e) => updateTask(task.id, { content: e.target.value })}
                className="w-full bg-transparent text-2xl font-semibold outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Status</label>
                  <select
                    value={task.columnId}
                    onChange={(e) => {
                      const to = e.target.value;
                      moveTask(task.id, to, 0);
                    }}
                    className="w-full rounded-md bg-zinc-950 border border-zinc-800 p-2 text-sm"
                  >
                    {columns.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Priority</label>
                  <select
                    value={task.priority}
                    onChange={(e) => updateTask(task.id, { priority: e.target.value as Priority })}
                    className="w-full rounded-md bg-zinc-950 border border-zinc-800 p-2 text-sm"
                  >
                    {["Low", "Medium", "High"].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="text-xs text-zinc-400">Tags</label>
                  <input
                    value={task.tags.join(", ")}
                    onChange={(e) => updateTask(task.id, { tags: e.target.value.split(",").map(t => t.trim()).filter(Boolean) })}
                    className="w-full rounded-md bg-zinc-950 border border-zinc-800 p-2 text-sm"
                    placeholder="bug, product, v1"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-zinc-400">Description</label>
                <textarea
                  value={task.description ?? ""}
                  onChange={(e) => updateTask(task.id, { description: e.target.value })}
                  rows={6}
                  className="w-full rounded-md bg-zinc-950 border border-zinc-800 p-3 text-sm"
                  placeholder="Notes..."
                />
              </div>
              <div className="flex justify-end">
                <button onClick={onClose} className={cn("rounded-md px-3 py-1.5 text-sm", "bg-violet-500 text-white hover:bg-violet-600")}>Close</button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}