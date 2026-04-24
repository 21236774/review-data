"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface DayRecord {
  date: string;
  total_score: number;
  max_score: number;
  percentage: number;
  has_review: boolean;
  pnl: number | null;
}

interface ScoreItem {
  rule_id: number;
  rule_title: string;
  score: number;
  violation_note: string;
}

interface RuleItem {
  id: number;
  title: string;
}

interface ReviewData {
  pnl: number;
  good_points: string;
  bad_points: string;
  summary: string;
}

function getScoreColor(pct: number) {
  if (pct >= 90)
    return {
      bar: "bg-emerald-500",
      text: "text-emerald-600",
      bg: "bg-emerald-50",
      badge: "bg-emerald-50 text-emerald-600",
    };
  if (pct >= 75)
    return {
      bar: "bg-blue-500",
      text: "text-blue-600",
      bg: "bg-blue-50",
      badge: "bg-blue-50 text-blue-600",
    };
  if (pct >= 60)
    return {
      bar: "bg-orange-400",
      text: "text-orange-600",
      bg: "bg-orange-50",
      badge: "bg-orange-50 text-orange-600",
    };
  return {
    bar: "bg-red-400",
    text: "text-red-600",
    bg: "bg-red-50",
    badge: "bg-red-50 text-red-600",
  };
}

// 把日期统一转成 yyyy-mm-dd，兼容 ISO 格式
function toISODate(dateStr: string): string {
  if (!dateStr) return "";
  return dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
}

function getRuleScoreStyle(score: number) {
  if (score === 3) return "bg-emerald-50 text-emerald-600 border-emerald-100";
  if (score === 2) return "bg-blue-50 text-blue-600 border-blue-100";
  if (score === 1) return "bg-orange-50 text-orange-600 border-orange-100";
  return "bg-red-50 text-red-600 border-red-100";
}

function formatDate(dateStr: string) {
  if (!dateStr) {
    return { full: "--", short: "--/--", weekday: "--" };
  }
  // 兼容 ISO 格式（如 2024-01-15T00:00:00.000Z）
  const normalized = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
  const d = new Date(normalized + "T00:00:00");
  if (isNaN(d.getTime())) {
    return { full: dateStr, short: "--/--", weekday: "--" };
  }
  const week = ["日", "一", "二", "三", "四", "五", "六"];
  return {
    full: d.toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
    short: `${d.getMonth() + 1}/${d.getDate()}`,
    weekday: `周${week[d.getDay()]}`,
  };
}

export default function HistoryPage() {
  const router = useRouter();
  const [records, setRecords] = useState<DayRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;

  // 弹框状态
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [detailScores, setDetailScores] = useState<ScoreItem[]>([]);
  const [detailRules, setDetailRules] = useState<RuleItem[]>([]);
  const [detailReview, setDetailReview] = useState<ReviewData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailRecord, setDetailRecord] = useState<DayRecord | null>(null);

  const loadHistory = useCallback(
    (p: number) => {
      fetch(`/api/history?page=${p}&pageSize=${pageSize}`)
        .then((res) => res.json())
        .then((data) => {
          if (!data.success) {
            router.push("/login");
            return;
          }
          setRecords(data.data);
          setTotal(data.total);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    },
    [router, pageSize]
  );

  useEffect(() => {
    loadHistory(page);
  }, [page, loadHistory]);

  const openDetail = async (rec: DayRecord) => {
    const isoDate = toISODate(rec.date);
    setSelectedDate(isoDate);
    setDetailRecord(rec);
    setDetailLoading(true);
    try {
      const [scoresRes, reviewRes] = await Promise.all([
        fetch(`/api/daily-scores?date=${isoDate}`),
        fetch(`/api/daily-reviews?date=${isoDate}`),
      ]);
      const scoresData = await scoresRes.json();
      const reviewData = await reviewRes.json();
      setDetailScores(scoresData.success ? scoresData.data : []);
      setDetailRules(scoresData.success ? scoresData.rules : []);
      setDetailReview(reviewData.success ? reviewData.data : null);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedDate(null);
    setDetailRecord(null);
    setDetailScores([]);
    setDetailRules([]);
    setDetailReview(null);
  };

  const totalPages = Math.ceil(total / pageSize);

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
          <h1 className="text-xl font-bold text-slate-800">历史记录</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            共 {total} 条记录，点击任意一天查看详情
          </p>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-16 text-center">
          <div className="text-5xl mb-4">📭</div>
          <p className="text-slate-500 font-medium mb-1">还没有任何记录</p>
          <p className="text-sm text-slate-400 mb-6">
            先去完成今天的打分和复盘吧
          </p>
          <div className="flex gap-3 justify-center">
            <Link
              href="/score"
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-all"
            >
              去打分
            </Link>
            <Link
              href="/review"
              className="px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-xl hover:bg-emerald-600 transition-all"
            >
              去复盘
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {records.map((rec) => {
              const color = getScoreColor(rec.percentage);
              const dt = formatDate(rec.date);
              return (
                <div
                  key={rec.date}
                  onClick={() => openDetail(rec)}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all duration-200 overflow-hidden cursor-pointer"
                >
                  {/* 顶部进度条 */}
                  <div className="h-1 bg-slate-100">
                    <div
                      className={`h-full ${color.bar} transition-all duration-500`}
                      style={{ width: `${rec.percentage}%` }}
                    />
                  </div>

                  <div className="flex items-center gap-4 px-5 py-4">
                    {/* 日期 */}
                    <div className="text-center shrink-0 w-12">
                      <p className="text-lg font-bold text-slate-800 leading-none">
                        {dt.short}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {dt.weekday}
                      </p>
                    </div>

                    <div className="w-px h-10 bg-slate-100 shrink-0" />

                    {/* 得分率 */}
                    <div className="shrink-0">
                      <div className={`text-2xl font-bold ${color.text}`}>
                        {rec.percentage}%
                      </div>
                      <div className="text-xs text-slate-400">
                        {rec.total_score}/{rec.max_score}分
                      </div>
                    </div>

                    {/* 盈亏 */}
                    <div className="flex-1 min-w-0">
                      {rec.has_review && rec.pnl !== null ? (
                        <div
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-sm font-semibold ${
                            rec.pnl > 0
                              ? "bg-red-50 text-red-500"
                              : rec.pnl < 0
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-slate-50 text-slate-500"
                          }`}
                        >
                          {rec.pnl > 0 ? "📈" : rec.pnl < 0 ? "📉" : "➖"}
                          {rec.pnl > 0 ? "+" : ""}
                          {rec.pnl.toLocaleString()}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-300">
                          未填写复盘
                        </span>
                      )}
                    </div>

                    {/* 查看详情指示 */}
                    <div className="shrink-0 text-slate-300">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                上一页
              </button>
              <span className="text-sm text-slate-500 px-2">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                下一页
              </button>
            </div>
          )}
        </>
      )}

      {/* 详情弹框 */}
      {selectedDate && detailRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={closeDetail}
        >
          {/* 遮罩 */}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

          {/* 弹框内容 */}
          <div
            className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {detailLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {/* 弹框头部 */}
                <div className="sticky top-0 bg-white/90 backdrop-blur z-10 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      {formatDate(selectedDate).full}
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`text-sm font-semibold ${
                          getScoreColor(detailRecord.percentage).text
                        }`}
                      >
                        {detailRecord.percentage}%
                      </span>
                      <span className="text-xs text-slate-400">
                        ({detailRecord.total_score}/{detailRecord.max_score}分)
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={closeDetail}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                <div className="px-6 py-4 space-y-5">
                  {/* 盈亏 */}
                  {detailRecord.has_review && detailRecord.pnl !== null && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-500">当日盈亏：</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-sm font-semibold ${
                          detailRecord.pnl > 0
                            ? "bg-red-50 text-red-500"
                            : detailRecord.pnl < 0
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-slate-50 text-slate-500"
                        }`}
                      >
                        {detailRecord.pnl > 0
                          ? "📈 +"
                          : detailRecord.pnl < 0
                          ? "📉 "
                          : "➖ "}
                        {detailRecord.pnl.toLocaleString()}
                      </span>
                    </div>
                  )}

                  {/* 打分明细 */}
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-2">
                      打分明细
                    </h3>
                    {detailScores.length === 0 ? (
                      <p className="text-sm text-slate-400">暂无打分记录</p>
                    ) : (
                      <div className="space-y-2">
                        {detailScores.map((item) => (
                          <div
                            key={item.rule_id}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-xl border ${getRuleScoreStyle(
                              item.score
                            )}`}
                          >
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium">
                                {item.rule_title}
                              </p>
                              {item.violation_note && item.score < 3 && (
                                <p className="text-xs mt-0.5 opacity-80 truncate">
                                  备注：{item.violation_note}
                                </p>
                              )}
                            </div>
                            <div className="shrink-0 ml-3">
                              <span className="text-sm font-bold">
                                {item.score}分
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 未打分的规则 */}
                    {detailRules.length > detailScores.length && (
                      <div className="mt-2 space-y-2">
                        {detailRules
                          .filter(
                            (r) => !detailScores.find((s) => s.rule_id === r.id)
                          )
                          .map((r) => (
                            <div
                              key={r.id}
                              className="flex items-center justify-between px-3 py-2.5 rounded-xl border bg-slate-50 text-slate-400 border-slate-100"
                            >
                              <span className="text-sm">{r.title}</span>
                              <span className="text-sm">未打分</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  {/* 复盘内容 */}
                  {detailReview && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-slate-700">
                        复盘内容
                      </h3>

                      {detailReview.good_points && (
                        <div className="bg-emerald-50 rounded-xl px-4 py-3">
                          <p className="text-xs font-medium text-emerald-600 mb-1">
                            优点
                          </p>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">
                            {detailReview.good_points}
                          </p>
                        </div>
                      )}

                      {detailReview.bad_points && (
                        <div className="bg-red-50 rounded-xl px-4 py-3">
                          <p className="text-xs font-medium text-red-600 mb-1">
                            不足
                          </p>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">
                            {detailReview.bad_points}
                          </p>
                        </div>
                      )}

                      {detailReview.summary && (
                        <div className="bg-blue-50 rounded-xl px-4 py-3">
                          <p className="text-xs font-medium text-blue-600 mb-1">
                            总结
                          </p>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">
                            {detailReview.summary}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {!detailReview && detailRecord.has_review === false && (
                    <div className="text-center py-4 text-sm text-slate-400">
                      未填写复盘
                    </div>
                  )}
                </div>

                {/* 底部关闭按钮 */}
                <div className="sticky bottom-0 bg-white/90 backdrop-blur border-t border-slate-100 px-6 py-3 flex justify-center">
                  <button
                    onClick={closeDetail}
                    className="px-6 py-2 bg-slate-800 text-white text-sm font-medium rounded-xl hover:bg-slate-700 transition-all"
                  >
                    关闭
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
