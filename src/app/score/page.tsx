"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "../ToastProvider";

interface Rule {
  id: number;
  title: string;
}

interface ScoreItem {
  rule_id: number;
  score: number;
  violation_note: string;
}

const scoreLabels = ["严重违反", "部分违反", "基本遵守", "完全遵守"];
const scoreColors = [
  "bg-red-500",
  "bg-orange-400",
  "bg-blue-400",
  "bg-emerald-500",
];

export default function ScorePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const [date, setDate] = useState(
    () => searchParams.get("date") || new Date().toISOString().split("T")[0]
  );
  const [rules, setRules] = useState<Rule[]>([]);
  const [scores, setScores] = useState<Record<number, ScoreItem>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadScores = (d: string, currentRules: Rule[]) => {
    fetch(`/api/daily-scores?date=${d}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          const map: Record<number, ScoreItem> = {};
          for (const s of data.data) {
            map[s.rule_id] = {
              rule_id: s.rule_id,
              score: s.score,
              violation_note: s.violation_note || "",
            };
          }
          for (const r of currentRules) {
            if (!map[r.id]) {
              map[r.id] = { rule_id: r.id, score: 3, violation_note: "" };
            }
          }
          setScores(map);
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    let mounted = true;
    fetch("/api/rules")
      .then((res) => res.json())
      .then((data) => {
        if (!mounted) return;
        if (data.success) {
          setRules(data.data);
          loadScores(date, data.data);
        } else {
          router.push("/login");
        }
      })
      .catch(() => {
        if (!mounted) return;
        router.push("/login");
      });
    return () => {
      mounted = false;
    };
  }, [router, date]);

  const handleScoreChange = (ruleId: number, score: number) => {
    setScores((prev) => ({ ...prev, [ruleId]: { ...prev[ruleId], score } }));
  };

  const handleNoteChange = (ruleId: number, note: string) => {
    setScores((prev) => ({
      ...prev,
      [ruleId]: { ...prev[ruleId], violation_note: note },
    }));
  };

  const totalScore = rules.reduce(
    (sum, r) => sum + (scores[r.id]?.score || 0),
    0
  );
  const maxScore = rules.length * 3;
  const percentage =
    maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  const handleSave = async () => {
    setSaving(true);
    const payload = rules.map(
      (r) => scores[r.id] || { rule_id: r.id, score: 3, violation_note: "" }
    );
    const res = await fetch("/api/daily-scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, scores: payload }),
    });
    const data = await res.json();
    setSaving(false);
    if (data.success) {
      toast("打分保存成功", "success");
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

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">每日交易打分</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            对照纪律逐项自评，追踪交易自律表现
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

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-6">
        <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-100 flex items-center gap-2 text-xs text-slate-500">
          <span className="inline-block w-2 h-2 rounded-full bg-blue-500" />
          评分标准：0分=严重违反 / 1分=部分违反 / 2分=基本遵守 / 3分=完全遵守
        </div>
        <div className="divide-y divide-slate-50">
          {rules.map((rule, idx) => (
            <div
              key={rule.id}
              className="px-5 py-4 hover:bg-slate-50/30 transition-colors"
            >
              <div className="flex items-start gap-4">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 text-slate-500 text-xs font-bold shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 mb-3">
                    {rule.title}
                  </p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {[0, 1, 2, 3].map((s) => (
                      <button
                        key={s}
                        onClick={() => handleScoreChange(rule.id, s)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                          scores[rule.id]?.score === s
                            ? `${scoreColors[s]} text-white shadow-md`
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                      >
                        {s}分 · {scoreLabels[s]}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={scores[rule.id]?.violation_note || ""}
                    onChange={(e) => handleNoteChange(rule.id, e.target.value)}
                    placeholder="如有违规行为，请填写具体行为..."
                    className="w-full bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm font-medium text-slate-500">今日总分</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold text-slate-800">
                {totalScore}
              </span>
              <span className="text-lg text-slate-400">/ {maxScore}</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-sm font-medium text-slate-500">得分率</span>
            <div
              className={`text-3xl font-bold mt-1 ${
                percentage >= 80
                  ? "text-emerald-500"
                  : percentage >= 60
                  ? "text-blue-500"
                  : "text-orange-500"
              }`}
            >
              {percentage}%
            </div>
          </div>
        </div>
        <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              percentage >= 80
                ? "bg-emerald-500"
                : percentage >= 60
                ? "bg-blue-500"
                : "bg-orange-400"
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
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
          {saving ? "保存中..." : "保存打分"}
        </button>
      </div>
    </div>
  );
}
