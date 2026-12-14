/** Instructions for the AI step: a fixed preamble plus your content system doc, read fresh on every run. */
export function buildInstructions(hostName: string, contentSystem: string): string {
  return (
    `You are reading a Fathom meeting transcript for ${hostName}. ` +
    `Using the content system below, identify every moment that meets its criteria for a strong LinkedIn post from ${hostName}, ` +
    "ordered from strongest pillar alignment to weakest. Return one item per moment with: " +
    "summary (one sentence summary of the post), " +
    "theme (the content pillar, using the pillar name exactly as written in the content system), " +
    "quote (the verbatim trigger quote with its timestamp like (5:00)), " +
    "timestamp (the quote's start time converted to whole seconds, digits only), " +
    "context (1-2 sentences on who/what/when), " +
    "and gutReaction (raw insight or why it resonates). " +
    "Follow any rules in the content system about what not to capture strictly. " +
    "If nothing in the transcript qualifies, return an empty list.\n\n" +
    "# CONTENT SYSTEM\n\n" +
    contentSystem
  );
}
