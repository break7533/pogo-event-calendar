import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { VERIFICATION_LABELS } from "../../content/labels.ts";
import type { Verification } from "../../content/schema/index.ts";
import { Disclosure } from "../common/Disclosure.tsx";
import { useItemContext } from "./context.ts";
import styles from "./blocks.module.css";

const TONE: Record<Verification, string> = {
  official: styles.official ?? "",
  corroborated: styles.info ?? "",
  "single-source": styles.caution ?? "",
  unverified: styles.caution ?? "",
  disputed: styles.disputed ?? "",
};

/** Verification as icon + text, only for exceptions (non-official), unless the page notice covers it. */
export function VerificationLabel({ verification }: { verification: Verification | undefined }) {
  const { showVerification } = useItemContext();
  if (!verification || verification === "official" || !showVerification) return null;
  const Icon = verification === "disputed" ? ShieldAlert : verification === "corroborated" ? ShieldCheck : ShieldQuestion;
  return (
    <span className={`${styles.verification} ${TONE[verification]}`}>
      <Icon aria-hidden="true" size={14} strokeWidth={2} />
      {VERIFICATION_LABELS[verification]}
    </span>
  );
}

/** "Sources (n)": the item's cited sources as links. Nothing when it cites none. */
export function SourceLinks({ ids }: { ids: readonly string[] | undefined }) {
  const { sources } = useItemContext();
  const cited = (ids ?? []).flatMap((id) => {
    const source = sources.get(id);
    return source ? [source] : [];
  });
  if (cited.length === 0) return null;
  return (
    <Disclosure summary={`Sources (${cited.length})`}>
      <ul className={styles.sources}>
        {cited.map((source) => (
          <li key={source.id}>
            <a href={source.url} rel="noopener noreferrer">
              {source.name}
            </a>
            {source.type === "official" ? <span className={styles.sourceType}> · official</span> : null}
          </li>
        ))}
      </ul>
    </Disclosure>
  );
}

/** Caveats and unknowns ("Not announced: …"), always visible. */
export function Caveats({ caveats, unknowns }: { caveats?: readonly string[] | undefined; unknowns?: readonly string[] | undefined }) {
  const lines = [...(caveats ?? []), ...(unknowns ?? [])];
  if (lines.length === 0) return null;
  return (
    <ul className={styles.caveats}>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
