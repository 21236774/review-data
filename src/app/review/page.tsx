"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "../ToastProvider";

export default function ReviewPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const [date, setDate] = useState(
    () => searchParams.get("date") || new Date().toISOString().split("T")[0]
  );
  const [pnl, setPnl] = useState("");
  const [goodPoints, setGoodPoints] = useState("");
  const [badPoints, setBadPoints] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch(`/api/daily-reviews?date=${date}`)
      .then((res) => res.json())
      .then((data) => {
        if (!mounted) return;
        if (data.success) {
          if (data.data) {
            setPnl(data.data.pnl?.toString() || "");
            setGoodPoints(data.data.good_points || "");
            setBadPoints(data.data.bad_points || "");
            setSummary(data.data.summary || "");
          } else {
            setPnl("");
            setGoodPoints("");
            setBadPoints("");
            setSummary("");
          }
        } else {
          router.push("/login");
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, [date, router]);

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch("/api/daily-reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        pnl: Number(pnl) || 0,
        good_points: goodPoints,
        bad_points: badPoints,
        summary,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (data.success) {
      toast("复盘保存成功", "success");
    } else {
      toast(data.message || "保存失败", "error");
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

  const pnlNum = Number(pnl) || 0;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">每日交易复盘</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            回顾当日交易，记录得失与改进方向
          </p>
        </div>
        <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-100 px-3 py-2 shadow-sm">
          <svg
            className="w-4 h-4 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setLoading(true);
            }}
            className="bg-transparent text-sm text-slate-700 focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-600 mb-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 text-xs font-bold">
            ¥
          </span>
          当日盈亏
        </label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            step="0.01"
            value={pnl}
            onChange={(e) => setPnl(e.target.value)}
            placeholder="+1000 / -500"
            className={`flex-1 bg-slate-50 border rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all ${
              pnlNum > 0
                ? "text-red-500 border-red-100 bg-red-50/30"
                : pnlNum < 0
                ? "text-emerald-600 border-emerald-100 bg-emerald-50/30"
                : "border-slate-200 text-slate-700"
            }`}
          />
          {pnlNum !== 0 && (
            <span
              className={`text-sm font-bold px-3 py-2 rounded-xl ${
                pnlNum > 0
                  ? "bg-red-50 text-red-500"
                  : "bg-emerald-50 text-emerald-600"
              }`}
            >
              {pnlNum > 0 ? "📈 盈利" : "📉 亏损"}
            </span>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-600 mb-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-blue-50 text-blue-600 text-xs font-bold">
            1
          </span>
          今天做得好的1个地方
        </label>
        <textarea
          value={goodPoints}
          onChange={(e) => setGoodPoints(e.target.value)}
          rows={3}
          placeholder="写下今天交易中做得好的地方..."
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all resize-none"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-600 mb-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-orange-50 text-orange-600 text-xs font-bold">
            2
          </span>
          今天最想扇自己一巴掌的操作
        </label>
        <textarea
          value={badPoints}
          onChange={(e) => setBadPoints(e.target.value)}
          rows={3}
          placeholder="写下今天最后悔的操作..."
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all resize-none"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-6">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-600 mb-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-violet-50 text-violet-600 text-xs font-bold">
            📝
          </span>
          总结与明日计划
        </label>
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={3}
          placeholder="今日总结、明日操作计划..."
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all resize-none"
        />
      </div>

      <div className="flex justify-center">
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-10 py-3 text-sm font-semibold shadow-md shadow-blue-200 hover:shadow-lg hover:shadow-blue-200 transition-all disabled:opacity-50 disabled:shadow-none flex items-center gap-2"
        >
          {saving && (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          )}
          {saving ? "保存中..." : "保存复盘"}
        </button>
      </div>
    </div>
  );
}
