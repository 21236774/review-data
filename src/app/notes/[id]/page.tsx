"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface NoteDetail {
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

export default function NoteDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [note, setNote] = useState<NoteDetail | null>(null);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([fetch(`/api/notes?id=${id}`), fetch("/api/auth/me")])
      .then(async ([noteRes, meRes]) => {
        const noteData = await noteRes.json();
        const meData = await meRes.json();
        if (noteData.success) {
          setNote(noteData.data);
        } else {
          router.push("/notes");
          return;
        }
        if (meData.success) {
          setUser(meData.data);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id, router]);

  const handleDelete = async () => {
    if (!confirm("确定要删除这条心得吗？")) return;
    setDeleting(true);
    const res = await fetch(`/api/notes?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    setDeleting(false);
    if (data.success) {
      router.push("/notes");
    } else {
      alert(data.message || "删除失败");
    }
  };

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

  if (!note) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-center">
        <p className="text-slate-500">内容不存在</p>
        <Link
          href="/notes"
          className="inline-block mt-4 text-sm text-blue-600 hover:underline"
        >
          返回列表
        </Link>
      </div>
    );
  }

  const isMine = user?.userId === note.user_id;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* 返回 */}
      <div className="mb-4">
        <Link
          href="/notes"
          className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 transition-colors"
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
              d="M15 19l-7-7 7-7"
            />
          </svg>
          返回列表
        </Link>
      </div>

      {/* 头部 */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-4">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-xl font-bold text-slate-800">{note.title}</h1>
          <span
            className={`shrink-0 text-xs px-2.5 py-1 rounded-full font-medium ${
              note.visibility === "public"
                ? "bg-blue-50 text-blue-600"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {note.visibility === "public" ? "公开" : "私密"}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-3 text-sm text-slate-400">
          <span className="font-medium text-slate-600">{note.username}</span>
          <span>·</span>
          <span>{formatTime(note.created_at)}</span>
        </div>
      </div>

      {/* 内容 */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <div className="prose prose-slate prose-sm max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {note.content}
          </ReactMarkdown>
        </div>
      </div>

      {/* 操作按钮 */}
      {isMine && (
        <div className="flex justify-center gap-3 mt-8">
          <Link
            href={`/notes/new?edit=${note.id}`}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-all"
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
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
              />
            </svg>
            编辑
          </Link>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-red-500 text-white text-sm font-medium rounded-xl hover:bg-red-600 transition-all disabled:opacity-50"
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
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            {deleting ? "删除中..." : "删除"}
          </button>
        </div>
      )}
    </div>
  );
}
