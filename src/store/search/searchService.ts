import { apiService } from '@/services/APIService';
import type { SearchItem, SearchPayload } from './searchTypes';
import type { AxiosRequestConfig } from 'axios';

export interface SearchSectionResponse {
  items: SearchItem[];
}

export class SearchService {
  static async searchSection(
    apiEndpoint: string,
    transformResponse: (data: unknown) => SearchItem[],
    payload: SearchPayload,
    signal?: AbortSignal,
  ): Promise<SearchSectionResponse> {
    const { q, page = 1, inboxId } = payload;
    const params: { q: string; page: number; inbox_id?: number } = { q, page };
    if (inboxId && inboxId > 0) {
      params.inbox_id = inboxId;
    }
    const response = await apiService.get(apiEndpoint, {
      params,
      signal,
    } as AxiosRequestConfig);

    const transformedItems = transformResponse(response.data);

    return {
      items: transformedItems || [],
    };
  }
}
