import { DndContext, DragEndEvent, DragOverEvent, DragOverlay, PointerSensor, closestCorners, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { useKanban, select } from "../store/kanban";
import { useShallow } from "zustand/react/shallow";
import { ColumnView } from "./Column";
import { TaskCard } from "./TaskCard";
import { useMemo, useState } from "react";
import confetti from "canvas-confetti";

export function Board({ onOpenTask, query }: { onOpenTask?: (id: string) => void; query?: string }) {
  const columns = useKanban(useShallow(select.columnsArray));
  const tasksById = useKanban(select.tasksById);
  const reorderColumns = useKanban(s => s.reorderColumns);
  const moveTask = useKanban(s => s.moveTask);
  const reorderTask = useKanban(s => s.reorderTask);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const overlay = useMemo(() => activeTaskId ? <TaskCard task={tasksById[activeTaskId]} onOpen={() => { }} /> : null, [activeTaskId, tasksById]);

  const finalizeTaskDrop = (active: any, over: any, save = true) => {
    if (!over) return;
    const task = active.data.current?.task;
    const overId = over.id as string;
    const overType = over.data.current?.type;
    let toColumnId = overType === "TASK" ? (over.data.current?.task.columnId as string) : overId;
    const list = columns.find(c => c.id === toColumnId)?.taskIds ?? [];
    const toIndex = overType === "TASK" ? list.indexOf(overId) : list.length;
    if (task.columnId === toColumnId) reorderTask(toColumnId, task.id, toIndex, save);
    else moveTask(task.id, toColumnId, toIndex, save);
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over) { setActiveTaskId(null); return; }
    const type = active.data.current?.type;

    if (type === "COLUMN") {
      const from = active.id as string;
      const to = over.id as string;
      if (from !== to) reorderColumns(from, to);
    } else if (type === "TASK") {
      finalizeTaskDrop(active, over, true);
      const task = active.data.current?.task;
      const overId = over.id as string;
      const overType = over.data.current?.type;
      let toColumnId = overType === "TASK" ? (over.data.current?.task.columnId as string) : overId;
      if (task && task.columnId !== toColumnId) {
        const col = columns.find(c => c.id === toColumnId);
        if (col?.title.toLowerCase() === "done") {
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        }
      }
    }
    setActiveTaskId(null);
  };

  const onDragOver = (e: DragOverEvent) => {
    const { active, over } = e;
    if (!over) return;
    const type = active.data.current?.type;
    if (type === "TASK") {
      finalizeTaskDrop(active, over, false);
    }
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={(e) => { if (e.active.data.current?.type === "TASK") setActiveTaskId(e.active.id as string); }} onDragOver={onDragOver} onDragEnd={onDragEnd}>
      <div className="scrollbar-thin flex gap-4 overflow-x-auto px-24 pt-16 h-full border border-zinc-800 rounded-xl glass">
        <SortableContext items={columns.map(c => c.id)} strategy={horizontalListSortingStrategy}>
          {columns.map((col, idx) => (
            <ColumnView key={col.id} column={col} index={idx} query={query} openTask={(id) => onOpenTask?.(id)} />
          ))}
        </SortableContext>
      </div>
      <DragOverlay>{overlay}</DragOverlay>
    </DndContext>
  );
}