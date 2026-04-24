"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "../ToastProvider";

interface User {
  id: number;
  username: string;
  created_at: string;
}

export default function UsersPage() {
  const router = useRouter();
  const toast = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [editPassword, setEditPassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = () => {
    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setUsers(data.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (!mounted) return;
        if (!data.success || data.data.username !== "admin") {
          router.push("/");
          return;
        }
        setIsAdmin(true);
        loadUsers();
      })
      .catch(() => router.push("/"));
    return () => {
      mounted = false;
    };
  }, [router]);

  const handleAdd = async () => {
    if (!newUsername.trim() || !newPassword.trim()) return;
    setSubmitting(true);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: newUsername, password: newPassword }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (data.success) {
      setNewUsername("");
      setNewPassword("");
      setShowAdd(false);
      loadUsers();
      toast("用户创建成功", "success");
    } else {
      toast(data.message || "创建失败", "error");
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    setSubmitting(true);
    const res = await fetch("/api/users", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editing.id,
        username: editing.username,
        password: editPassword,
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (data.success) {
      setEditing(null);
      setEditPassword("");
      loadUsers();
      toast("修改成功", "success");
    } else {
      toast(data.message || "修改失败", "error");
    }
  };

  const handleDelete = async (id: number, username: string) => {
    if (!confirm(`确定删除用户 "${username}"？`)) return;
    const res = await fetch(`/api/users?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      loadUsers();
      toast("已删除用户", "success");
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
  if (!isAdmin) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">用户管理</h1>
          <p className="text-sm text-slate-400 mt-0.5">管理所有登录账号</p>
        </div>
        <button
          onClick={() => {
            setShowAdd(!showAdd);
            setEditing(null);
          }}
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 text-sm font-medium transition-all shadow-sm shadow-blue-200"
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
          新增用户
        </button>
      </div>

      {/* 新增面板 */}
      {showAdd && (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-sm p-5 mb-5 animate-slideIn">
          <h2 className="text-sm font-semibold text-slate-600 mb-4">
            创建新用户
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                用户名
              </label>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="输入用户名"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">密码</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="输入密码"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => {
                setShowAdd(false);
                setNewUsername("");
                setNewPassword("");
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium rounded-xl transition-all"
            >
              取消
            </button>
            <button
              onClick={handleAdd}
              disabled={
                submitting || !newUsername.trim() || !newPassword.trim()
              }
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-all disabled:opacity-40"
            >
              {submitting && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              创建用户
            </button>
          </div>
        </div>
      )}

      {/* 用户列表 */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {users.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="text-4xl mb-3">👥</div>
            <p className="text-sm text-slate-400">还没有用户</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {users.map((user) => (
              <div key={user.id} className="group">
                <div className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50/50 transition-colors">
                  {/* 头像 */}
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                    {user.username[0].toUpperCase()}
                  </div>
                  {/* 用户信息 */}
                  <div className="flex-1 min-w-0">
                    {editing?.id === user.id ? (
                      <input
                        type="text"
                        value={editing.username}
                        onChange={(e) =>
                          setEditing({ ...editing, username: e.target.value })
                        }
                        autoFocus
                        className="w-full bg-white border border-blue-300 rounded-lg px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                      />
                    ) : (
                      <div>
                        <p className="text-sm font-medium text-slate-700">
                          {user.username}
                        </p>
                        <p className="text-xs text-slate-400">
                          创建于{" "}
                          {new Date(user.created_at).toLocaleDateString(
                            "zh-CN"
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                  {/* 操作按钮 */}
                  <div className="flex items-center gap-1 shrink-0">
                    {editing?.id === user.id ? (
                      <>
                        <button
                          onClick={handleUpdate}
                          disabled={submitting}
                          className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-medium rounded-lg transition-all flex items-center gap-1 disabled:opacity-40"
                        >
                          {submitting && (
                            <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                          )}
                          保存
                        </button>
                        <button
                          onClick={() => {
                            setEditing(null);
                            setEditPassword("");
                          }}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium rounded-lg transition-all"
                        >
                          取消
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setEditing(user);
                            setEditPassword("");
                            setShowAdd(false);
                          }}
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
                          onClick={() => handleDelete(user.id, user.username)}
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
                {/* 修改密码展开区域 */}
                {editing?.id === user.id && (
                  <div className="px-5 pb-4 bg-slate-50/50">
                    <label className="block text-xs text-slate-400 mb-1">
                      新密码（留空不修改）
                    </label>
                    <input
                      type="password"
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      placeholder="输入新密码"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400 text-center mt-4">
        共 {users.length} 个用户 · 鼠标悬停显示操作按钮
      </p>
    </div>
  );
}
