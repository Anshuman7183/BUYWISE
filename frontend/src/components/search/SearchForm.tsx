import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Search } from "lucide-react";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import {
  RecommendationRequestSchema,
  type RecommendationRequest
} from "@buywise/contracts";

interface SearchFormProps {
  onSubmit: (query: string) => void;
  isLoading: boolean;
  initialQuery?: string;
}

export function SearchForm({ onSubmit, isLoading, initialQuery = "" }: SearchFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<RecommendationRequest>({
    resolver: zodResolver(RecommendationRequestSchema),
    defaultValues: { query: initialQuery }
  });
  useEffect(() => { reset({ query: initialQuery }); if (initialQuery) document.getElementById("recommendation-query")?.focus(); }, [initialQuery, reset]);

  return (
    <form onSubmit={handleSubmit(({ query }) => onSubmit(query))} noValidate className="w-full">
      <label htmlFor="recommendation-query" className="sr-only">What are you shopping for?</label>
      <div className="bw-search-shell glass-elevated flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="bw-search-input-wrap">
          <Search size={21} className="bw-muted shrink-0" aria-hidden="true" />
          <input
            id="recommendation-query"
            {...register("query")}
            placeholder="e.g. Best laptop under ₹70,000 for coding and gaming"
            className="bw-input text-base"
            autoComplete="off"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="bw-btn bw-btn-primary glass-control glass-control-primary min-h-14 rounded-[var(--bw-radius-lg)] px-6"
        >
          {isLoading ? "Finding options…" : "Find my options"}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
      {errors.query && (
        <p role="alert" className="mt-2 px-4 text-sm font-medium" style={{ color: "var(--bw-error)" }}>
          {errors.query.message}
        </p>
      )}
    </form>
  );
}
