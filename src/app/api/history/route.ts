import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { RowDataPacket } from "mysql2/promise";

// 把 mysql2 返回的 DATE 对象或字符串统一转成 yyyy-mm-dd，避免时区漂移
function toISODate(dateVal: unknown): string {
  if (!dateVal) return "";
  if (typeof dateVal === "string") {
    return dateVal.includes("T") ? dateVal.split("T")[0] : dateVal;
  }
  if (dateVal instanceof Date) {
    const y = dateVal.getFullYear();
    const m = String(dateVal.getMonth() + 1).padStart(2, "0");
    const d = String(dateVal.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(dateVal).split("T")[0];
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const pageSize = parseInt(searchParams.get("pageSize") || "20", 10);
  const offset = (page - 1) * pageSize;

  // 获取总纪律数（用于计算满分）
  const [rulesRows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) as total FROM rules"
  );
  const totalRules = (rulesRows[0]?.total as number) || 0;
  const maxScore = totalRules * 3;

  // 查询有打分记录的所有日期 + 每日汇总
  const [scoreRows] = await pool.query<RowDataPacket[]>(
    `SELECT
      date,
      SUM(score) as total_score,
      COUNT(*) as scored_rules
     FROM daily_scores
     WHERE user_id = ?
     GROUP BY date
     ORDER BY date DESC
     LIMIT ? OFFSET ?`,
    [user.userId, pageSize, offset]
  );

  // 查询对应日期是否有复盘
  const dates = scoreRows.map((r) => toISODate(r.date));
  const reviewMap: Record<string, { pnl: number; has_review: boolean }> = {};
  if (dates.length > 0) {
    const placeholders = dates.map(() => "?").join(",");
    const [reviewRows] = await pool.query<RowDataPacket[]>(
      `SELECT date, pnl FROM daily_reviews WHERE user_id = ? AND date IN (${placeholders})`,
      [user.userId, ...dates]
    );
    for (const r of reviewRows) {
      reviewMap[toISODate(r.date)] = { pnl: Number(r.pnl), has_review: true };
    }
  }

  // 查总条数（用于分页）
  const [countRows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(DISTINCT date) as total FROM daily_scores WHERE user_id = ?",
    [user.userId]
  );
  const total = (countRows[0]?.total as number) || 0;

  const data = scoreRows.map((r) => {
    const totalScore = Number(r.total_score);
    const pct = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
    const dateStr = toISODate(r.date);
    const review = reviewMap[dateStr];
    return {
      date: dateStr,
      total_score: totalScore,
      max_score: maxScore,
      percentage: pct,
      has_review: review?.has_review || false,
      pnl: review?.pnl ?? null,
    };
  });

  return NextResponse.json({ success: true, data, total, page, pageSize });
}
