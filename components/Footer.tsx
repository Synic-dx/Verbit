export default function Footer() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2 px-6 py-5 font-mono text-[11px] text-ink-3">
        <span>© 2026 Shinjan Garain</span>
        <span className="flex items-center gap-4">
          <a href="mailto:shinjan1280@gmail.com" className="transition-colors hover:text-ink">
            shinjan1280@gmail.com
          </a>
          <a
            href="https://github.com/Synic-dx"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-ink"
          >
            GitHub
          </a>
        </span>
      </div>
    </footer>
  );
}
