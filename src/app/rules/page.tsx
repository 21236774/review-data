"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "../ToastProvider";

interface Rule {
  id: number;
  title: string;
  sort_order: number;
}

export default function RulesPage() {
  const router = useRouter();
  const toast = useToast();
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);

  const reloadRules = () => {
    fetch("/api/rules")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setRules(data.data);
      });
  };

  useEffect(() => {
    let mounted = true;
    fetch("/api/rules")
      .then((res) => res.json())
      .then((data) => {
        if (!mounted) return;
        if (data.success) {
          setRules(data.data);
        } else {
          router.push("/login");
        }
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        router.push("/login");
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [router]);

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    setAdding(true);
    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle, sort_order: rules.length + 1 }),
    });
    const data = await res.json();
    setAdding(false);
    if (data.success) {
      setNewTitle("");
      reloadRules();
      toast("已添加新纪律", "success");
    } else {
      toast(data.message || "添加失败", "error");
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    const res = await fetch("/api/rules", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const data = await res.json();
    if (data.success) {
      setEditing(null);
      reloadRules();
      toast("保存成功", "success");
    } else {
      toast(data.message || "保存失败", "error");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("确定删除这条纪律？")) return;
    const res = await fetch(`/api/rules?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      reloadRules();
      toast("已删除", "success");
    } else {
      toast(data.message || "删除失败", "error");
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
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-800">交易纪律管理</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          管理交易约束，将其用于每日自评打分
        </p>
      </div>

      {/* 新增区域 */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-6">
        <h2 className="text-sm font-semibold text-slate-600 mb-3">新增纪律</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            placeholder="输入纪律内容，按 Enter 快速添加"
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
          />
          <button
            onClick={handleAdd}
            disabled={adding || !newTitle.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-5 py-2.5 text-sm font-medium transition-all disabled:opacity-40 flex items-center gap-1.5 shrink-0"
          >
            {adding ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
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
            )}
            添加
          </button>
        </div>
      </div>

      {/* 纪律列表 */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {rules.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="text-4xl mb-3">📊</div>
            <p className="text-sm text-slate-400">
              还没有纪律，点击上方添加第一条吧
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {rules.map((rule, idx) => (
              <div
                key={rule.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50/50 transition-colors group"
              >
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 text-blue-500 text-xs font-bold shrink-0">
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  {editing?.id === rule.id ? (
                    <input
                      type="text"
                      value={editing.title}
                      onChange={(e) =>
                        setEditing({ ...editing, title: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleUpdate();
                        if (e.key === "Escape") setEditing(null);
                      }}
                      autoFocus
                      className="w-full bg-white border border-blue-300 rounded-lg px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                  ) : (
                    <p className="text-sm text-slate-700 truncate">
                      {rule.title}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {editing?.id === rule.id ? (
                    <>
                      <button
                        onClick={handleUpdate}
                        className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-medium rounded-lg transition-all"
                      >
                        保存
                      </button>
                      <button
                        onClick={() => setEditing(null)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium rounded-lg transition-all"
                      >
                        取消
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setEditing(rule)}
                        className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        title="编辑"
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
                      </button>
                      <button
                        onClick={() => handleDelete(rule.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        title="删除"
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
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400 text-center mt-4">
        共 {rules.length} 条纪律 · 鼠标悬停显示操作按钮
      </p>
    </div>
  );
}
