import api from './client';
import type { TaskCreate, TaskUpdate, TaskResponse } from '@/types/task';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const tasksApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<TaskResponse>>('/tasks/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<TaskResponse>>(`/tasks/${id}`)
      .then((r) => r.data.data),

  create: (data: TaskCreate) =>
    api.post<ApiResponse<TaskResponse>>('/tasks/', data)
      .then((r) => r.data.data),

  update: (id: string, data: TaskUpdate, expectedVersion: number) =>
    api.put<ApiResponse<TaskResponse>>(`/tasks/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/tasks/${id}`),

  getSubtasks: (id: string) =>
    api.get<ApiListResponse<TaskResponse>>(`/tasks/${id}/subtasks`)
      .then((r) => r.data),

  createSubtask: (id: string, data: TaskCreate) =>
    api.post<ApiResponse<TaskResponse>>(`/tasks/${id}/subtasks`, data)
      .then((r) => r.data.data),
};
