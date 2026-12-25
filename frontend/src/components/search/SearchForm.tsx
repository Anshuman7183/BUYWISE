import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LoaderCircle, Search } from "lucide-react";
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
  const { register, handleSubmit, reset, formState: { errors } } = useForm<RecommendationRequest>({
    resolver: zodResolver(RecommendationRequestSchema),
    defaultValues: { query: initialQuery }
  });
  useEffect(() => { reset({ query: initialQuery }); }, [initialQuery, reset]);

  return (
    <form role="search" onSubmit={handleSubmit(({ query }) => onSubmit(query))} noValidate className="w-full">
      <label htmlFor="recommendation-query" className="sr-only">What are you shopping for?</label>
      <div className="bw-search">
        <Search size={21} className="bw-muted shrink-0" aria-hidden="true" />
        <input
          id="recommendation-query"
          {...register("query")}
          placeholder="What do you need?"
          aria-invalid={errors.query ? true : undefined}
          aria-describedby={errors.query ? "query-error" : undefined}
          autoComplete="off"
          enterKeyHint="search"
        />
        <button type="submit" disabled={isLoading} aria-label="Find my options" className="bw-btn bw-btn-primary">
          {isLoading ? <LoaderCircle size={18} className="bw-spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
          <span className="bw-search-text">{isLoading ? "Searching" : "Find my options"}</span>
        </button>
      </div>
      {errors.query && <p id="query-error" role="alert" className="bw-field-error">{errors.query.message}</p>}
    </form>
  );
}
