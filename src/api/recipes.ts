import { api } from './client';
import type {
  CreateRecipePayload,
  PublicRecipe,
  Recipe,
  SearchRecipeParams,
  UpdateRecipePayload,
} from '@/types/recipe';

export const recipesApi = {
  async findMine(): Promise<Recipe[]> {
    const { data } = await api.get<Recipe[]>('/recipes');
    return data;
  },
  async findDisabled(): Promise<Recipe[]> {
    const { data } = await api.get<Recipe[]>('/recipes/disabled');
    return data;
  },
  async search(params: SearchRecipeParams): Promise<Recipe[]> {
    const { data } = await api.get<Recipe[]>('/recipes/search', { params });
    return data;
  },
  async findOne(id: string): Promise<Recipe> {
    const { data } = await api.get<Recipe>(`/recipes/${id}`);
    return data;
  },
  async create(payload: CreateRecipePayload): Promise<Recipe> {
    const { data } = await api.post<Recipe>('/recipes', payload);
    return data;
  },
  async update(id: string, payload: UpdateRecipePayload): Promise<Recipe> {
    const { data } = await api.patch<Recipe>(`/recipes/${id}`, payload);
    return data;
  },
  async toggleFavorite(id: string): Promise<Recipe> {
    const { data } = await api.patch<Recipe>(`/recipes/${id}/favorite`);
    return data;
  },
  async setEnabled(id: string, isEnabled: boolean): Promise<Recipe> {
    const { data } = await api.patch<Recipe>(`/recipes/${id}/${isEnabled ? 'enable' : 'disable'}`);
    return data;
  },
  async scale(id: string, servings: number): Promise<Recipe> {
    const { data } = await api.get<Recipe>(`/recipes/${id}/scale`, { params: { servings } });
    return data;
  },
  async createShareLink(id: string): Promise<{ shareToken: string }> {
    const { data } = await api.post<{ shareToken: string }>(`/recipes/${id}/share`);
    return data;
  },
  async revokeShareLink(id: string): Promise<void> {
    await api.delete(`/recipes/${id}/share`);
  },
  async findPublic(token: string): Promise<PublicRecipe> {
    const { data } = await api.get<PublicRecipe>(`/public/recipes/${token}`);
    return data;
  },
  async exportPdf(id: string, name: string): Promise<void> {
    const { data, headers } = await api.get<Blob>(`/recipes/${id}/pdf`, { responseType: 'blob' });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.pdf`;
    const disposition = String(headers['content-disposition'] ?? '');
    const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
    if (utf8) {
      try {
        link.download = decodeURIComponent(utf8);
      } catch {
        link.download = `${name}.pdf`;
      }
    }
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
