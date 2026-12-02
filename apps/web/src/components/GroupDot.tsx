/** Category colour dot; Uncategorized (no colour) is a grey outline. */
export function GroupDot({ color }: { color: string | null | undefined }) {
  return color ? (
    <span className="dot" style={{ background: color }} aria-hidden />
  ) : (
    <span className="dot dot-outline" aria-hidden />
  );
}
