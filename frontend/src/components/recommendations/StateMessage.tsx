import { motion } from "framer-motion";
import type { ReactNode } from "react";

export type NextStep = { label: string; onSelect: () => void };

/** One clear, friendly message with at least one thing to do next. */
export function StateMessage({ title, children, steps, note, role }: { title: string; children: ReactNode; steps: NextStep[]; note?: string; role?: "alert" }) {
  return <motion.section role={role} aria-labelledby="state-heading" className="bw-state" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
    <h2 id="state-heading">{title}</h2>
    <p>{children}</p>
    {note && <p className="bw-label mt-8">{note}</p>}
    <div className="bw-state-steps">{steps.map(({ label, onSelect }) => <button key={label} type="button" className="bw-example" onClick={onSelect}>{label}</button>)}</div>
  </motion.section>;
}
