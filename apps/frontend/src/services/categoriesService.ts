import api from './api';

export interface Category {
  id?: string;
  _id?: string;
  name: string;
  icon: string;
  color: string;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type CategoryInput = Omit<
  Category,
  'id' | '_id' | 'userId' | 'createdAt' | 'updatedAt'
>;

export const categoriesService = {
  getAll: async (): Promise<Category[]> => {
    const response = await api.get('/categories');
    return response.data;
  },
  create: async (input: CategoryInput): Promise<Category> => {
    const response = await api.post('/categories', input);
    return response.data;
  },
  update: async (id: string, input: Partial<CategoryInput>): Promise<Category> => {
    const response = await api.patch(`/categories/${id}`, input);
    return response.data;
  },
  remove: async (id: string): Promise<void> => {
    await api.delete(`/categories/${id}`);
  },
};