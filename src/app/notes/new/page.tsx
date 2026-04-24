"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function NoteEditPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // 用 ref 追踪是否正在加载，避免在 effect 里同步调用 setLoading
  const isLoadingRef = useRef(false);

  // 加载编辑数据
  useEffect(() => {
    if (!editId) return;
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;
    // 延迟设置 loading 展示 loading状态
    Promise.resolve().then(() => setLoading(true));
    fetch(`/api/notes?id=${editId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setTitle(data.data.title || "");
          setContent(data.data.content || "");
          setVisibility(data.data.visibility || "public");
        } else {
          router.push("/notes");
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [editId, router]);

  // Word / HTML 粘贴转 Markdown
  // 策略：有纯文本时优先直接粘贴（语雀等 MD 源码复制走这里），只有纯文本为空且有 HTML 时才转换（Word 情况）
  const handlePaste = useCallback(
    async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const html = e.clipboardData.getData("text/html");
      const plain = e.clipboardData.getData("text/plain");

      // 有纯文本就让浏览器默认处理（语雀/其他 MD 编辑器复制的 MD 源码）
      if (plain) return;

      // 纯文本为空但有 HTML（通常是 Word 富文本），转换为 Markdown
      if (!html) return;

      e.preventDefault();
      try {
        const TurndownService = (await import("turndown")).default;
        const turndown = new TurndownService({
          headingStyle: "atx",
          bulletListMarker: "-",
          codeBlockStyle: "fenced",
        });
        // 去掉 Word 带来的多余样式标签
        turndown.remove(["style", "script"]);
        const md = turndown.turndown(html);

        const textarea = textareaRef.current;
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const before = content.slice(0, start);
        const after = content.slice(end);
        const newContent = before + md + after;
        setContent(newContent);

        // 恢复光标位置
        requestAnimationFrame(() => {
          textarea.selectionStart = textarea.selectionEnd = start + md.length;
          textarea.focus();
        });
      } catch {
        // turndown 加载失败，不做处理，让默认行为执行
      }
    },
    [content]
  );

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      alert("标题和内容不能为空");
      return;
    }
    setSaving(true);
    const url = editId ? `/api/notes?id=${editId}` : "/api/notes";
    const method = editId ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        content: content.trim(),
        visibility,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (data.success) {
      router.push("/notes");
    } else {
      alert(data.message || "保存失败");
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

      <h1 className="text-xl font-bold text-slate-800 mb-6">
        {editId ? "编辑心得" : "新增心得"}
      </h1>

      {/* 标题 */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
        <label className="block text-sm font-medium text-slate-600 mb-2">
          标题
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="请输入标题..."
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
        />
      </div>

      {/* 可见性 */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
        <label className="block text-sm font-medium text-slate-600 mb-2">
          可见范围
        </label>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setVisibility("public")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all ${
              visibility === "public"
                ? "bg-blue-50 border-blue-200 text-blue-600"
                : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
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
                d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064"
              />
            </svg>
            所有人可见
          </button>
          <button
            type="button"
            onClick={() => setVisibility("private")}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all ${
              visibility === "private"
                ? "bg-blue-50 border-blue-200 text-blue-600"
                : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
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
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            仅自己可见
          </button>
        </div>
      </div>

      {/* 编辑器 */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-slate-600">
            内容（支持 Markdown）
          </label>
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            {showPreview ? "隐藏预览" : "显示预览"}
          </button>
        </div>
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onPaste={handlePaste}
          rows={showPreview ? 8 : 14}
          placeholder="在这里写下你的交易心得...&#10;支持 Markdown 语法，直接从 Word 复制粘贴可自动转换格式"
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all resize-none font-mono leading-relaxed"
        />

        {/* 实时预览 */}
        {showPreview && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-400 mb-2">预览</p>
            <div className="bg-slate-50 rounded-xl px-4 py-3 prose prose-slate prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content || "*暂无内容*"}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>

      {/* 底部保存按钮 */}
      <div className="flex justify-center mt-6">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-10 py-3 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-all shadow-md shadow-blue-200 disabled:opacity-50 disabled:shadow-none"
        >
          {saving && (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          )}
          {saving ? "保存中..." : "保存"}
        </button>
      </div>
    </div>
  );
}
