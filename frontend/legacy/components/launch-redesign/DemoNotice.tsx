const REPOSITORY = "https://github.com/Anshuman7183/BUYWISE";

/** One line that says what is real here and what is not. */
export function DemoNotice() {
  return <p className="bw-notice bw-notice-info mt-4 text-sm" role="note">
    <strong>Demo:</strong> Gemini reads your request live. The products are samples.{" "}
    <a className="bw-accent font-semibold underline" href={`${REPOSITORY}#measured`} target="_blank" rel="noopener noreferrer">Test scores</a>{" · "}
    <a className="bw-accent font-semibold underline" href={REPOSITORY} target="_blank" rel="noopener noreferrer">GitHub</a>
  </p>;
}
