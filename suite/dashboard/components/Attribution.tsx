/**
 * The attribution Ahrefs' Domain Rating licence requires next to any DR shown: "Domain Rating by Ahrefs", linked to
 * https://ahrefs.com/. Never hide or remove it.
 */
export function Attribution({ className }: { className?: string }) {
  return (
    <a href="https://ahrefs.com/" target="_blank" rel="noreferrer" className={`text-caption text-fg-tertiary underline ${className ?? ''}`}>
      Domain Rating by Ahrefs
    </a>
  );
}
