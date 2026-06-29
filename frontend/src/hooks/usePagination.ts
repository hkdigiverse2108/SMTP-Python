import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getList } from '@/api/common';

export function usePagination(endpoint: string, defaultLimit = 10, additionalParams = {}) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(defaultLimit);
  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: [endpoint, page, limit, search, additionalParams],
    queryFn: () => getList(endpoint, { page, limit, search, ...additionalParams }).then(r => r.data.data),
  });

  return {
    ...query,
    page,
    setPage,
    limit,
    setLimit,
    search,
    setSearch,
    totalPages: query.data?.totalPages ?? 1,
    hasNext: query.data?.hasNext ?? false,
    hasPrev: query.data?.hasPrev ?? false,
  };
}
