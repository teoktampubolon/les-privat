"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, FileText, Play } from "lucide-react";
import type { DbTopic, MaterialWithRelations } from "@/types/database";

interface TopicAccordionSidebarProps {
  subjectName: string;
  currentMaterialId: string;
  currentTopicId: string | null;
  topics: DbTopic[];
  materials: MaterialWithRelations[];
}

export function TopicAccordionSidebar({
  subjectName,
  currentMaterialId,
  currentTopicId,
  topics,
  materials,
}: TopicAccordionSidebarProps) {
  const [openTopicIds, setOpenTopicIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (currentTopicId) {
      initial[currentTopicId] = true;
    } else if (topics[0]) {
      initial[topics[0].id] = true;
    }
    initial["uncategorized"] = !currentTopicId;
    return initial;
  });

  function toggleTopic(key: string) {
    setOpenTopicIds((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const uncategorized = materials.filter((m) => !m.topic_id);

  const groups = [
    ...topics
      .map((t) => ({
        key: t.id,
        title: t.name,
        items: materials.filter((m) => m.topic_id === t.id),
      }))
      .filter((g) => g.items.length > 0),
    ...(uncategorized.length > 0
      ? [{ key: "uncategorized", title: "Materi Lainnya", items: uncategorized }]
      : []),
  ];

  return (
    <aside className="overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-white">
      <div className="border-b border-[#1E1F23]/12 bg-[#FAF8F3] px-5 py-4">
        <h2 className="font-heading text-base font-bold text-[#1E1F23]">
          Daftar Materi {subjectName}
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          {materials.length} materi tersedia
        </p>
      </div>

      <div className="divide-y divide-[#1E1F23]/12">
        {groups.map((group, idx) => {
          const isOpen = Boolean(openTopicIds[group.key]);
          return (
            <div key={group.key}>
              <button
                type="button"
                onClick={() => toggleTopic(group.key)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[#FAF8F3]"
              >
                <div>
                  <span className="text-sm font-bold text-[#1E1F23]">
                    {String(idx + 1).padStart(2, "0")}. {group.title}
                  </span>
                  <span className="ml-2 text-xs font-medium text-slate-500">
                    ({group.items.length})
                  </span>
                </div>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-[#1E1F23]" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#1E1F23]" />
                )}
              </button>

              {isOpen && (
                <div className="border-t border-[#1E1F23]/10 bg-[#FAF8F3] py-1.5">
                  {group.items.map((item) => {
                    const isCurrent = item.id === currentMaterialId;
                    return (
                      <Link
                        key={item.id}
                        href={`/materi/${item.id}`}
                        className={`flex items-center justify-between gap-3 px-5 py-2.5 text-xs transition-colors sm:text-sm ${
                          isCurrent
                            ? "bg-[#FFE27A]/70 font-bold text-[#1E1F23]"
                            : "font-medium text-slate-700 hover:bg-white hover:text-[#1E1F23]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                              isCurrent
                                ? "bg-[#EA582C] text-white"
                                : "bg-[#1E1F23]/10 text-[#1E1F23]"
                            }`}
                          >
                            {item.youtube_id ? (
                              <Play className="h-3 w-3 fill-current" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                          </span>
                          <span className="truncate">{item.title}</span>
                        </div>
                        {item.duration_label && (
                          <span className="shrink-0 text-[11px] font-medium text-slate-500">
                            {item.duration_label}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
