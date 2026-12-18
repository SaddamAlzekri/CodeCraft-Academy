import { apiRequest } from "./request";

export interface CourseItem {
  id: number;
  title: string;
  lessons?: number;
  price?: number;
  isSpecial?: boolean;
  challenges?: string;
  description?: string;
  level?: string;
  requirements?: string;
  category?: string;
  theme?: string;
  downloadUrl?: string;
  ViewCount?: number;
  viewCount?: number;
}

export const course = {
  getAll(signal?: AbortSignal) {
    return apiRequest<CourseItem[]>("/api/courses", {
      method: "GET",
      signal,
      errorMessage: "تعذر تحميل قائمة الكورسات.",
    });
  },

  getById(id: number, signal?: AbortSignal) {
    return apiRequest<CourseItem>(`/api/courses/${id}`, {
      method: "GET",
      signal,
      errorMessage: "تعذر تحميل بيانات الكورس.",
    });
  },
};
