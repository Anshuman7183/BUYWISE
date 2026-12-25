import { RecommendationClientError } from "../../services/recommendationClient";
import { StateMessage } from "./StateMessage";

export function RequestError({ error, onRetry, onHome }: { error: unknown; onRetry: () => void; onHome: () => void }) {
  const kind = error instanceof RecommendationClientError ? error.kind : "server";
  if (kind === "aborted") return null;
  const retry = { label: "Try again", onSelect: onRetry };
  const home = { label: "Back to the start", onSelect: onHome };
  const message = error instanceof Error ? error.message : "";
  if (kind === "limit") return <StateMessage role="alert" title="The free limit has been reached" steps={/tomorrow/i.test(message) ? [home] : [retry, home]}>{message} BUYWISE runs only on free services, so searches are limited.</StateMessage>;
  if (kind === "connection") return <StateMessage role="alert" title="The server didn’t answer" steps={[retry, home]}>It may still be waking up, which can take about a minute on the free plan. Your request is kept, so you can try it again.</StateMessage>;
  if (kind === "invalid-request") return <StateMessage role="alert" title="That request couldn’t be used" steps={[home]}>{message}</StateMessage>;
  return <StateMessage role="alert" title="Something went wrong on the server" steps={[retry, home]}>No results came back for this request. Trying again usually helps.</StateMessage>;
}
