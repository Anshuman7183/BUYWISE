import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import type { AdvisorRequest, AdvisorResponse } from "@buywise/contracts";
import { getDataMode } from "../services/recommendationClient";
import { AdvisorClientError, fetchAdvisor } from "../services/advisorClient";
export function useAdvisor() { const controller = useRef<AbortController | null>(null); const sequence = useRef(0); const mutation = useMutation<AdvisorResponse, AdvisorClientError, AdvisorRequest>({ mutationFn: async (request) => { controller.current?.abort(); const next = new AbortController(); controller.current = next; const current = ++sequence.current; const result = await fetchAdvisor(request, getDataMode(), next.signal); if (current !== sequence.current) throw new AdvisorClientError("aborted", "Advisor request superseded."); return result; } }); const cancel = () => { sequence.current += 1; controller.current?.abort(); controller.current = null; mutation.reset(); }; useEffect(() => () => { sequence.current += 1; controller.current?.abort(); }, []); return { ...mutation, ask: mutation.mutateAsync, cancel }; }
