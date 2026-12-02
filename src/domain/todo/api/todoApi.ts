import { apiClient } from '@/common/api/apiClient';
import type { ApiResponse } from '@/common/types/api';

import type {
  CreateTodoRequest,
  TodoListResponse,
  TodoPageResponse,
  TodoResponse,
  UpdateTodoCompletionRequest,
  UpdateTodoDateRequest,
  UpdateTodoRequest,
} from '@/domain/todo/types';

const TODO_LIST_PAGE_SIZE = 100;

// BE는 페이지 단위(기본 20개)로 내려주므로 hasNext가 false가 될 때까지 모두 받아 { todos } 형태로 돌려준다
export async function getTodoList(): Promise<TodoListResponse> {
  const todos: TodoResponse[] = [];
  let page = 0;
  let hasNext = true;

  while (hasNext) {
    const response = await apiClient.get<ApiResponse<TodoPageResponse>>('/api/v1/todo/list', {
      params: { page, size: TODO_LIST_PAGE_SIZE },
    });
    const { content, hasNext: hasNextPage } = response.data.data;

    // BE의 recurrence 응답은 FE TodoRecurrenceRule과 모양이 달라 반복 연동 전까지 사용하지 않는다
    todos.push(...content.map((todo) => ({ ...todo, recurrence: null })));
    hasNext = hasNextPage;
    page += 1;
  }

  return { todos };
}

export async function createTodo(request: CreateTodoRequest) {
  // dueTime/recurrence는 BE CreateTodoRequest와 다른 FE 전용 필드라 BE가 받는 필드만 골라서 보낸다
  const { title, dueDate, categoryId, notificationStatus } = request;
  const response = await apiClient.post<ApiResponse<TodoResponse>>('/api/v1/todo', {
    title,
    dueDate,
    categoryId,
    notificationStatus,
  });

  return response.data.data;
}

export async function updateTodo(request: UpdateTodoRequest) {
  // recurrence는 BE UpdateTodoRequest와 모양이 달라 반복 연동 전까지 보내지 않는다.
  // TODO: BE는 categoryId: null을 "기존 값 유지"로 처리해 카테고리를 "없음"으로 되돌릴 수 없다 (BE 확인 필요)
  const { todoId, title, categoryId, notificationStatus } = request;
  const response = await apiClient.patch<ApiResponse<TodoResponse>>('/api/v1/todo', {
    todoId,
    title,
    categoryId,
    notificationStatus,
  });

  return response.data.data;
}

export async function updateTodoDate(request: UpdateTodoDateRequest) {
  // dueTime/isPostponed는 FE 전용 필드라 BE가 받는 todoId, dueDate만 보낸다
  const { todoId, dueDate } = request;
  const response = await apiClient.patch<ApiResponse<TodoResponse>>('/api/v1/todo/date', {
    todoId,
    dueDate,
  });

  return response.data.data;
}

// DELETE는 경로에 id가 없고 body로 todoId를 받으므로 axios의 data 옵션으로 보낸다
export async function deleteTodo(todoId: number) {
  await apiClient.delete('/api/v1/todo', { data: { todoId } });
}

export async function updateTodoCompletion(request: UpdateTodoCompletionRequest) {
  const response = await apiClient.patch<ApiResponse<TodoResponse>>(
    '/api/v1/todo/completion',
    request,
  );

  return response.data.data;
}
