import { create } from 'zustand';
import {
  categoriesService,
  type Category,
  type CategoryInput,
} from '../services/categoriesService';

interface CategoriesStore {
  categories: Category[];
  loading: boolean;
  error: string | null;
  fetchCategories: () => Promise<void>;
  createCategory: (input: CategoryInput) => Promise<Category>;
  updateCategory: (
    id: string,
    input: Partial<CategoryInput>
  ) => Promise<Category | null>;
  deleteCategory: (id: string) => Promise<void>;
}

export const useCategoriesStore = create<CategoriesStore>((set) => ({
  categories: [],
  loading: false,
  error: null,

  fetchCategories: async () => {
    set({ loading: true, error: null });
    try {
      const data = await categoriesService.getAll();
      set({ categories: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch categories', loading: false });
      throw error;
    }
  },

  createCategory: async (input) => {
    set({ loading: true, error: null });
    try {
      const created = await categoriesService.create(input);
      set((state) => ({
        categories: [...state.categories, created].sort((a, b) =>
          a.name.localeCompare(b.name)
        ),
        loading: false,
      }));
      return created;
    } catch (error) {
      set({ error: 'Failed to create category', loading: false });
      throw error;
    }
  },

  updateCategory: async (id, input) => {
    set({ loading: true, error: null });
    try {
      const updated = await categoriesService.update(id, input);
      set((state) => ({
        categories: state.categories.map((c) =>
          (c.id ?? c._id) === id ? updated : c
        ),
        loading: false,
      }));
      return updated;
    } catch (error) {
      set({ error: 'Failed to update category', loading: false });
      throw error;
    }
  },

  deleteCategory: async (id) => {
    set({ loading: true, error: null });
    try {
      await categoriesService.remove(id);
      set((state) => ({
        categories: state.categories.filter((c) => (c.id ?? c._id) !== id),
        loading: false,
      }));
    } catch (error) {
      set({ error: 'Failed to delete category', loading: false });
      throw error;
    }
  },
}));