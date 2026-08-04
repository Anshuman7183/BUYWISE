import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import type { ComparisonRequest, ComparisonResponse } from "@buywise/contracts";
import { ComparisonClientError, fetchComparison } from "../services/comparisonClient";
import { getDataMode } from "../services/recommendationClient";

export function useComparison() {
  const controller = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  const mutation = useMutation<ComparisonResponse, ComparisonClientError, ComparisonRequest>({
    mutationFn: async (request) => {
      controller.current?.abort();
      const next = new AbortController();
      controller.current = next;
      const currentSequence = ++sequence.current;
      const result = await fetchComparison(request, getDataMode(), next.signal);
      if (currentSequence !== sequence.current) throw new ComparisonClientError("aborted", "Comparison superseded.");
      return result;
    }
  });
  const cancel = () => { sequence.current += 1; controller.current?.abort(); controller.current = null; mutation.reset(); };
  return { ...mutation, compare: mutation.mutate, compareAsync: mutation.mutateAsync, cancel };
}
