import { PageHeader } from "../components/common/PageHeader.tsx";

/** "/season". Content arrives in W6. */
export function SeasonPage() {
  return (
    <PageHeader
      kicker="Season"
      title="Current season"
      lead="The current season's dates, bonuses and hemisphere notes will appear here."
    />
  );
}
