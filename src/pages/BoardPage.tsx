import '../App.css'
import { useState, useEffect } from 'react'
import { Board } from '../components/Board'
import { useKanban, select } from '../store/kanban'
import { Plus, Columns, Search, FilePlus2, Trash2, X, LogOut } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { TaskModal } from '../components/TaskModal'
import { cn } from '../lib/cn'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function BoardPage() {
    const addColumn = useKanban(s => s.addColumn)
    const columnsArr = useKanban(useShallow(select.columnsArray))
    const columnsCount = columnsArr.length
    const boards = useKanban(useShallow(select.boardsArray))
    const activeBoard = useKanban(select.activeBoard)
    const addBoard = useKanban(s => s.addBoard)
    const deleteBoard = useKanban(s => s.deleteBoard)
    const setActiveBoard = useKanban(s => s.setActiveBoard)
    const clearBoard = useKanban(s => s.clearBoard)
    const [modalTaskId, setModalTaskId] = useState<string | null>(null)
    const [query, setQuery] = useState("")

    const fetchBoards = useKanban(s => s.fetchBoards);
    useEffect(() => {
        fetchBoards();
    }, [fetchBoards]);

    const { logout, user } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    }

    return (
        <div className="h-full flex flex-col ">
            <header className="app-header sticky top-0 z-40 py-12">
                <div className="mx-auto max-w-7xl px-4 py-3 rounded-xl border border-zinc-800 glass flex items-center gap-3 ">
                    <div className="flex items-center gap-2 ">
                        <Columns className="h-5 w-5 text-violet-400" />
                        <span className="font-semibold">KanbanPro</span>
                        <select
                            value={activeBoard?.id || ''}
                            onChange={(e) => setActiveBoard(e.target.value)}
                            className="ml-2 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-sm text-zinc-300"
                        >
                            {boards.map(b => (<option key={b.id} value={b.id}>{b.title}</option>))}
                        </select>
                    </div>
                    <div className="flex-1" />
                    <div className="hidden md:flex items-center gap-2 w-[420px]">
                        <div className="relative w-full">
                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks..." className="w-full rounded-md border border-zinc-800 bg-zinc-900 pl-8 pr-3 py-1.5 text-sm outline-none focus:border-violet-500" />
                        </div>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        <div className='flex items-center gap-2 mr-2 px-2 border-r border-zinc-800 text-sm text-zinc-400'>
                            <span>{user?.name || 'User'}</span>
                        </div>
                        <button className="rounded-md px-2.5 py-1.5 text-sm border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800" onClick={() => addBoard('New Board')}>
                            <span className="inline-flex items-center gap-1"><FilePlus2 className="h-4 w-4" /> New Page</span>
                        </button>
                        <button className="rounded-md px-2.5 py-1.5 text-sm border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800" onClick={() => { if (activeBoard && confirm("Delete this board?")) deleteBoard(activeBoard.id) }}>
                            <span className="inline-flex items-center gap-1"><X className="h-4 w-4" /> Delete Page</span>
                        </button>
                        <button className="rounded-md px-2.5 py-1.5 text-sm border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800" onClick={() => activeBoard && clearBoard(activeBoard.id)}>
                            <span className="inline-flex items-center gap-1"><Trash2 className="h-4 w-4" /> Clear All</span>
                        </button>
                        <button
                            className={cn('add-column-btn rounded-md px-2.5 py-1.5 text-sm', 'bg-violet-500 text-white hover:bg-violet-600')}
                            onClick={() => addColumn(`Column ${columnsCount + 1}`)}
                        >
                            <span className="inline-flex items-center gap-1"><Plus className="h-4 w-4" /> Add Column</span>
                        </button>
                        <button title="Sign Out" onClick={handleLogout} className="rounded-md px-2 py-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors">
                            <LogOut className="h-5 w-5" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="flex-1 relative bg-zinc-950 text-zinc-100">
                <div className="aurora-1" />
                <Board onOpenTask={(id) => setModalTaskId(id)} query={query} />
                <div className="fixed bottom-4 left-0 right-0 flex justify-center">
                    <button
                        className={cn('rounded-full px-4 py-2 text-sm border border-zinc-800 bg-zinc-900/80 backdrop-blur text-zinc-200 hover:bg-zinc-800/80')}
                        onClick={() => addColumn(`Column ${columnsCount + 1}`)}
                    >
                        <span className="inline-flex items-center gap-1"><Plus className="h-4 w-4" /> Add Column</span>
                    </button>
                </div>
            </main>

            <TaskModal taskId={modalTaskId} onClose={() => setModalTaskId(null)} />
        </div>
    )
}
