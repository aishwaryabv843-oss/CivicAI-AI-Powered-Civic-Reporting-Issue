import { useState } from 'react';
export function usePagination(initialLimit = 20) {
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = initialLimit;
  const pages = Math.ceil(total / limit) || 1;
  const reset = () => setPage(1);
  return { page, limit, total, pages, setPage, setTotal, reset };
}
