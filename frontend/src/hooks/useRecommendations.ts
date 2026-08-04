import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { fetchRecommendation, getDataMode } from "../services/recommendationClient";

export function useRecommendations(query: string | null) {
  const mode = getDataMode();

  return useQuery({
    queryKey: ["recommendations", mode, query],
    queryFn: ({ signal }) => fetchRecommendation(query ?? "", mode, signal),
    enabled: query !== null,
    retry: (failureCount, error) => {
      if (mode !== "api" || !axios.isAxiosError(error) || error.response) {
        return false;
      }

      return failureCount < 1;
    },
    staleTime: 5 * 60 * 1000
  });
}
