import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { RowDataPacket } from "mysql2/promise";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  if (!date)
    return NextResponse.json(
      { success: false, message: "日期必填" },
      { status: 400 }
    );

  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM daily_reviews WHERE user_id = ? AND date = ?",
    [user.userId, date]
  );
  return NextResponse.json({ success: true, data: rows[0] || null });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );

  const { date, pnl, good_points, bad_points, summary } = await req.json();
  if (!date)
    return NextResponse.json(
      { success: false, message: "日期必填" },
      { status: 400 }
    );

  await pool.query(
    `
    INSERT INTO daily_reviews (user_id, date, pnl, good_points, bad_points, summary)
    VALUES (?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE pnl = VALUES(pnl), good_points = VALUES(good_points), bad_points = VALUES(bad_points), summary = VALUES(summary)
  `,
    [
      user.userId,
      date,
      pnl || 0,
      good_points || "",
      bad_points || "",
      summary || "",
    ]
  );

  return NextResponse.json({ success: true });
}
