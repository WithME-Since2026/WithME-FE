import { apiClient } from '@/common/api/apiClient';
import type { ApiResponse } from '@/common/types/api';

import type {
  CategoryResponse,
  CreateCategoryRequest,
  TodoCategoryResponse,
  UpdateCategoryRequest,
} from '@/domain/todo/types';

export async function getTodoCategories() {
  const response =
    await apiClient.get<ApiResponse<TodoCategoryResponse[]>>('/api/v1/todo/category');

  return response.data.data;
}

export async function createCategory(request: CreateCategoryRequest) {
  const response = await apiClient.post<ApiResponse<CategoryResponse>>(
    '/api/v1/todo/category',
    request,
  );

  return response.data.data;
}

export async function updateCategory(request: UpdateCategoryRequest) {
  const response = await apiClient.patch<ApiResponse<CategoryResponse>>(
    '/api/v1/todo/category',
    request,
  );

  return response.data.data;
}

// DELETE는 경로에 id가 없고 body로 categoryId를 받으므로 axios의 data 옵션으로 보낸다
export async function deleteCategory(categoryId: number) {
  await apiClient.delete('/api/v1/todo/category', { data: { categoryId } });
}
