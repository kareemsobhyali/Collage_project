import { Response } from "express";

export interface PaginationParams {
  paginated: boolean;
  page: number;
  limit: number;
  skip: number;
  search: string;
}

/**
 * قراءة بارامترات التصفح والبحث بشكل متوافق تماماً مع النسخ السابقة:
 * إذا لم يتم تمرير `page` تعود البيانات كاملة كما هي دون تكسير الواجهات الحالية.
 */
export function parsePaginationParams(query: Record<string, any>): PaginationParams {
  const rawPage = query?.page;
  const paginated = rawPage !== undefined && rawPage !== null && String(rawPage).trim() !== "";
  const page = Math.max(1, parseInt(String(rawPage || "1"), 10) || 1);
  const rawLimit = parseInt(String(query?.limit || "50"), 10) || 50;
  const limit = Math.min(200, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;
  const search = typeof query?.search === "string" ? query.search.trim() : "";

  return { paginated, page, limit, skip, search };
}

export function setPaginationHeaders(res: Response, total: number, page: number, limit: number): void {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, limit)));
  res.setHeader("X-Total-Count", String(total));
  res.setHeader("X-Page", String(page));
  res.setHeader("X-Limit", String(limit));
  res.setHeader("X-Total-Pages", String(totalPages));
  res.setHeader("Access-Control-Expose-Headers", "X-Total-Count, X-Page, X-Limit, X-Total-Pages");
}
