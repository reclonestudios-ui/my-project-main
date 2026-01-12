export type Priority = "Low" | "Medium" | "High";

export interface Task {
  id: string;
  columnId: string;
  content: string;
  description?: string;
  priority: Priority;
  tags: string[];
}

export interface Column {
  id: string;
  title: string;
  taskIds: string[];
}