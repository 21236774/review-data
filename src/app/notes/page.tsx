"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface NoteItem {
  id: number;
  title: string;
  content: string;
  visibility: "public" | "private";
  user_id: number;
  username: string;
  created_at: string;
}

interface CurrentUser {
  userId: number;
  username: string;
}

function formatTime(dateStr: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetch("/api/notes"), fetch("/api/auth/me")])
      .then(async ([notesRes, meRes]) => {
        const notesData = await notesRes.json();
        const meData = await meRes.json();
        if (notesData.success) {
          setNotes(notesData.data);
        } else {
          router.push("/login");
          return;
        }
        if (meData.success) {
          setUser(meData.data);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          加载中...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-800">交易心得</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          记录交易中的思考、经验与教训
        </p>
      </div>

      {notes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-16 text-center">
          <div className="text-5xl mb-4">📝</div>
          <p className="text-slate-500 font-medium mb-1">还没有交易心得</p>
          <p className="text-sm text-slate-400 mb-6">
            写下你的第一条交易心得吧
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => {
            const isMine = user?.userId === note.user_id;
            return (
              <Link
                key={note.id}
                href={`/notes/${note.id}`}
                className="block bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all duration-200 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-slate-800 truncate">
                      {note.title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1 line-clamp-2">
                      {note.content.replace(/[#*_`\[\]!>\-]/g, " ").trim() ||
                        "无内容预览"}
                    </p>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        note.visibility === "public"
                          ? "bg-blue-50 text-blue-600"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {note.visibility === "public" ? "公开" : "私密"}
                    </span>
                    {isMine && (
                      <span className="text-xs text-slate-400">我的</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3 text-xs text-slate-400">
                  <span>{note.username}</span>
                  <span>·</span>
                  <span>{formatTime(note.created_at)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* 底部新增按钮 */}
      <div className="flex justify-center mt-8">
        <Link
          href="/notes/new"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-all shadow-md shadow-blue-200"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          新增心得
        </Link>
      </div>
    </div>
  );
}
