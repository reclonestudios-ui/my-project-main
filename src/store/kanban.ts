import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { Task, Column } from '../types';

interface Board {
    id: string;
    title: string;
    columns: Column[];
}

interface KanbanState {
    boards: Board[];
    activeBoardId: string | null;
    tasks: Record<string, Task>;

    // Actions
    fetchBoards: () => Promise<void>;
    addBoard: (title: string) => Promise<void>;
    deleteBoard: (id: string) => Promise<void>;
    setActiveBoard: (id: string) => void;
    clearBoard: (id: string) => void;

    addColumn: (title: string) => void;
    reorderColumns: (fromId: string, toId: string, save?: boolean) => void;

    renameColumn: (columnId: string, title: string) => void;
    removeColumn: (columnId: string) => void;

    addTask: (columnId: string, content: string) => void;
    moveTask: (taskId: string, toColumnId: string, toIndex: number, save?: boolean) => void;
    reorderTask: (columnId: string, taskId: string, toIndex: number, save?: boolean) => void;
    updateTask: (taskId: string, updates: Partial<Task>) => void;
    deleteTask: (taskId: string) => void;
}

// API Helper
const api = axios.create({
    baseURL: 'http://localhost:5000/api'
});

api.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Helper to transform state to backend format
const serializeBoard = (board: Board, tasks: Record<string, Task>) => {
    return {
        title: board.title,
        columns: board.columns.map(col => ({
            id: col.id,
            title: col.title,
            tasks: col.taskIds.map(tid => tasks[tid]).filter(Boolean)
        }))
    };
};

export const useKanban = create<KanbanState>((set, get) => ({
    boards: [],
    activeBoardId: null,
    tasks: {},

    fetchBoards: async () => {
        try {
            const res = await api.get('/boards');
            const boards: Board[] = [];
            const tasks: Record<string, Task> = {};

            res.data.forEach((b: any) => {
                const cols: Column[] = [];
                b.columns.forEach((c: any) => {
                    const taskIds: string[] = [];
                    c.tasks.forEach((t: any) => {
                        t.columnId = c.id; // Ensure columnId is set
                        tasks[t.id] = t;
                        taskIds.push(t.id);
                    });
                    cols.push({ id: c.id, title: c.title, taskIds });
                });
                boards.push({ id: b.id, title: b.title, columns: cols });
            });

            set({ boards, tasks, activeBoardId: boards.length > 0 ? boards[0].id : null });
        } catch (err) {
            console.error("Failed to fetch boards", err);
        }
    },

    addBoard: async (title) => {
        const tempId = uuidv4();
        const newBoard: Board = { id: tempId, title, columns: [] };
        set(state => ({ boards: [...state.boards, newBoard], activeBoardId: tempId }));

        try {
            const res = await api.post('/boards', { title, columns: [] });
            set(state => ({
                boards: state.boards.map(b => b.id === tempId ? { ...b, id: res.data.id } : b),
                activeBoardId: res.data.id
            }));
        } catch (err) {
            console.error(err);
        }
    },

    deleteBoard: async (id) => {
        set(state => ({ boards: state.boards.filter(b => b.id !== id) }));
        const s = get();
        if (s.activeBoardId === id) {
            set({ activeBoardId: s.boards.length > 0 ? s.boards[0].id : null });
        }
        await api.delete(`/boards/${id}`);
    },

    setActiveBoard: (id) => set({ activeBoardId: id }),

    clearBoard: (id) => {
        set(state => {
            const board = state.boards.find(b => b.id === id);
            if (!board) return {};
            const newColumns = board.columns.map(c => ({ ...c, taskIds: [] }));
            const newBoard = { ...board, columns: newColumns };
            return {
                boards: state.boards.map(b => b.id === id ? newBoard : b)
            };
        });
        const state = get();
        const board = state.boards.find(b => b.id === id);
        if (board) {
            const payload = serializeBoard(board, state.tasks);
            api.put(`/boards/${id}`, payload);
        }
    },

    addColumn: (title) => {
        const id = get().activeBoardId;
        if (!id) return;
        set(state => {
            const board = state.boards.find(b => b.id === id);
            if (!board) return {};
            const newCol: Column = { id: uuidv4(), title, taskIds: [] };
            const newBoard = { ...board, columns: [...board.columns, newCol] };
            return { boards: state.boards.map(b => b.id === id ? newBoard : b) };
        });
        const state = get();
        const board = state.boards.find(b => b.id === id);
        if (board) api.put(`/boards/${id}`, serializeBoard(board, state.tasks));
    },

    reorderColumns: (fromId, toId, save = true) => {
        const boardId = get().activeBoardId;
        if (!boardId) return;
        set(state => {
            const board = state.boards.find(b => b.id === boardId);
            if (!board) return {};
            const oldIndex = board.columns.findIndex(c => c.id === fromId);
            const newIndex = board.columns.findIndex(c => c.id === toId);
            const newCols = [...board.columns];
            const [removed] = newCols.splice(oldIndex, 1);
            newCols.splice(newIndex, 0, removed);
            return { boards: state.boards.map(b => b.id === boardId ? { ...b, columns: newCols } : b) };
        });
        const state = get();
        const board = state.boards.find(b => b.id === boardId);
        if (save && board) api.put(`/boards/${boardId}`, serializeBoard(board, state.tasks));
    },

    renameColumn: (columnId, title) => {
        const boardId = get().activeBoardId;
        if (!boardId) return;
        set(state => {
            const board = state.boards.find(b => b.id === boardId);
            if (!board) return {};
            const newCols = board.columns.map(c => c.id === columnId ? { ...c, title } : c);
            return { boards: state.boards.map(b => b.id === boardId ? { ...b, columns: newCols } : b) };
        });
        const state = get();
        const board = state.boards.find(b => b.id === boardId);
        if (board) api.put(`/boards/${boardId}`, serializeBoard(board, state.tasks));
    },

    removeColumn: (columnId) => {
        const boardId = get().activeBoardId;
        if (!boardId) return;
        set(state => {
            const board = state.boards.find(b => b.id === boardId);
            if (!board) return {};
            const newCols = board.columns.filter(c => c.id !== columnId);
            return { boards: state.boards.map(b => b.id === boardId ? { ...b, columns: newCols } : b) };
        });
        const state = get();
        const board = state.boards.find(b => b.id === boardId);
        if (board) api.put(`/boards/${boardId}`, serializeBoard(board, state.tasks));
    },

    addTask: (columnId, content) => {
        const boardId = get().activeBoardId;
        if (!boardId) return;
        const newTaskId = uuidv4();
        const newTask: Task = {
            id: newTaskId,
            columnId,
            content,
            priority: "Medium",
            tags: []
        };

        set(state => {
            const board = state.boards.find(b => b.id === boardId);
            if (!board) return {};
            const col = board.columns.find(c => c.id === columnId);
            if (!col) return {};

            const newCol = { ...col, taskIds: [...col.taskIds, newTaskId] };
            const newColumns = board.columns.map(c => c.id === columnId ? newCol : c);
            const newBoard = { ...board, columns: newColumns };

            return {
                tasks: { ...state.tasks, [newTaskId]: newTask },
                boards: state.boards.map(b => b.id === boardId ? newBoard : b)
            };
        });

        const state = get();
        const board = state.boards.find(b => b.id === boardId);
        if (board) api.put(`/boards/${boardId}`, serializeBoard(board, state.tasks));
    },

    moveTask: (taskId, toColumnId, toIndex, save = true) => {
        const boardId = get().activeBoardId;
        if (!boardId) return;
        set(state => {
            const board = state.boards.find(b => b.id === boardId);
            if (!board) return {};

            // Find current location of task (robustness: might be in multiple cols if bugged, but find returns first)
            const fromCol = board.columns.find(c => c.taskIds.includes(taskId));
            const toCol = board.columns.find(c => c.id === toColumnId);
            if (!fromCol || !toCol) return {};

            const newToTaskIds = [...toCol.taskIds];

            if (fromCol.id === toCol.id) {
                // Same column reorder
                const oldIndex = newToTaskIds.indexOf(taskId);
                if (oldIndex !== -1) newToTaskIds.splice(oldIndex, 1);
                newToTaskIds.splice(toIndex, 0, taskId);

                const newColumns = board.columns.map(c => c.id === toCol.id ? { ...c, taskIds: newToTaskIds } : c);
                return {
                    boards: state.boards.map(b => b.id === boardId ? { ...b, columns: newColumns } : b)
                };
            } else {
                // Different column
                const newFromTaskIds = fromCol.taskIds.filter(id => id !== taskId);
                newToTaskIds.splice(toIndex, 0, taskId);

                const newColumns = board.columns.map(c => {
                    if (c.id === fromCol.id) return { ...c, taskIds: newFromTaskIds };
                    if (c.id === toCol.id) return { ...c, taskIds: newToTaskIds };
                    return c;
                });

                const task = state.tasks[taskId];
                return {
                    tasks: { ...state.tasks, [taskId]: { ...task, columnId: toColumnId } },
                    boards: state.boards.map(b => b.id === boardId ? { ...b, columns: newColumns } : b)
                };
            }
        });
        const state = get();
        const board = state.boards.find(b => b.id === boardId);
        if (save && board) api.put(`/boards/${boardId}`, serializeBoard(board, state.tasks));
    },

    reorderTask: (columnId, taskId, toIndex, save = true) => {
        const boardId = get().activeBoardId;
        set(state => {
            const board = state.boards.find(b => b.id === boardId);
            if (!board) return {};
            const col = board.columns.find(c => c.id === columnId);
            if (!col) return {};

            const oldIndex = col.taskIds.indexOf(taskId);
            const newTaskIds = [...col.taskIds];
            const [removed] = newTaskIds.splice(oldIndex, 1);
            newTaskIds.splice(toIndex, 0, removed);

            const newColumns = board.columns.map(c => c.id === columnId ? { ...c, taskIds: newTaskIds } : c);
            return { boards: state.boards.map(b => b.id === boardId ? { ...b, columns: newColumns } : b) };
        });
        const state = get();
        const board = state.boards.find(b => b.id === boardId);
        if (save && board) api.put(`/boards/${boardId}`, serializeBoard(board, state.tasks));
    },

    updateTask: (taskId, updates) => {
        set(state => ({ tasks: { ...state.tasks, [taskId]: { ...state.tasks[taskId], ...updates } } }));
        const state = get();
        const boardId = state.activeBoardId;
        if (boardId) {
            const board = state.boards.find(b => b.id === boardId);
            if (board) api.put(`/boards/${boardId}`, serializeBoard(board, state.tasks));
        }
    },

    deleteTask: (taskId) => {
        const boardId = get().activeBoardId;
        if (!boardId) return;
        set(state => {
            const board = state.boards.find(b => b.id === boardId);
            if (!board) return {};
            const cols = board.columns.map(c => ({
                ...c,
                taskIds: c.taskIds.filter(id => id !== taskId)
            }));
            const { [taskId]: deleted, ...remainingTasks } = state.tasks;
            return {
                boards: state.boards.map(b => b.id === boardId ? { ...board, columns: cols } : b),
                tasks: remainingTasks
            };
        });
        const state = get();
        const board = state.boards.find(b => b.id === boardId);
        if (board) api.put(`/boards/${boardId}`, serializeBoard(board, state.tasks));
    }
}));

export const select = {
    columnsArray: (state: KanbanState) => {
        const board = state.boards.find(b => b.id === state.activeBoardId);
        return board ? board.columns : [];
    },
    tasksById: (state: KanbanState) => state.tasks,
    boardsArray: (state: KanbanState) => state.boards,
    activeBoard: (state: KanbanState) => state.boards.find(b => b.id === state.activeBoardId) || null,
};
