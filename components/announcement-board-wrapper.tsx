"use client";

import { useEffect, useState } from "react";
import type { Announcement } from "@/components/announcement-board";

export default function AnnouncementBoardWrapper() {
  // Always render the container and heading (SSR-safe)
  return (
    <section className="w-full mb-8">
      <div className="rounded-2xl border border-line bg-raised p-6 shadow-card flex flex-col gap-4 w-full">
        <h2 className="text-[15px] font-medium text-ink">Updates</h2>
        <AnnouncementBoardClientOnly />
      </div>
    </section>
  );
}

function AnnouncementBoardClientOnly() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/announcements")
      .then((res) => res.json())
      .then((data) => setAnnouncements(data.announcements || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-h-40 overflow-y-auto flex flex-col gap-3">
      {loading ? (
        Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="p-3 rounded-lg bg-ink/[0.04] flex flex-col gap-1 ink-wait">
            <span className="h-4 w-3/4 bg-ink/10 rounded mb-1" />
            <span className="h-3 w-1/3 bg-ink/[0.07] rounded" />
          </div>
        ))
      ) : announcements.length > 0 ? (
        announcements.map((a, i) => (
          <div key={i} className="p-3 rounded-lg bg-ink/[0.03] text-ink flex flex-col gap-1">
            <span className="text-sm">{a.message}</span>
            <span className="font-mono text-[11px] text-ink-3">{new Date(a.time).toLocaleString()}</span>
          </div>
        ))
      ) : (
        <div className="text-ink-3 text-sm">No updates yet</div>
      )}
    </div>
  );
}