import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes in-memory cache to preserve loaded data across section navigation
      gcTime: 15 * 60 * 1000,   // Keep unused query data in memory for 15 minutes
    },
  },
});
