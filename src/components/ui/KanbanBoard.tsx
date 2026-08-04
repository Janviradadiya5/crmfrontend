import type { ReactNode } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import type { DragEndEvent, DragOverEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export interface Column {
  id: string;
  title: string;
  items: Item[];
}

export interface Item {
  id: string;
  content: ReactNode;
}

interface DraggableItemProps {
  id: string;
  children: ReactNode;
}

function DraggableItem({ id, children }: DraggableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="bg-white p-4 rounded border border-surface-variant shadow-sm mb-2 cursor-move hover:border-primary transition-colors">
      {children}
    </div>
  );
}

interface DroppableColumnProps {
  column: Column;
}

function DroppableColumn({ column }: DroppableColumnProps) {
  const { setNodeRef } = useDroppable({
    id: column.id,
    data: {
      type: 'Column',
      column,
    },
  });

  return (
    <div className="flex-shrink-0 w-80 bg-surface-container rounded-lg p-4 flex flex-col">
      <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center justify-between">
        {column.title}
        <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-full">{column.items.length}</span>
      </h3>
      <div ref={setNodeRef} className="flex-1 min-h-[150px]">
        <SortableContext items={column.items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
          {column.items.map((item) => (
            <DraggableItem key={item.id} id={item.id}>
              {item.content}
            </DraggableItem>
          ))}
        </SortableContext>
      </div>
    </div>
  );
}

interface KanbanBoardProps {
  columns: Column[];
  onDragEnd: (event: DragEndEvent) => void;
  onDragOver?: (event: DragOverEvent) => void;
}

export function KanbanBoard({ columns, onDragEnd, onDragOver }: KanbanBoardProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // Require 5px movement before dragging starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragOver={onDragOver} onDragEnd={onDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4 h-[calc(100vh-180px)]">
        {columns.map((column) => (
          <DroppableColumn key={column.id} column={column} />
        ))}
      </div>
    </DndContext>
  );
}
