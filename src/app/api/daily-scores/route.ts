import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2/promise";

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
    `
    SELECT ds.*, r.title as rule_title
    FROM daily_scores ds
    JOIN rules r ON ds.rule_id = r.id
    WHERE ds.user_id = ? AND ds.date = ?
    ORDER BY r.sort_order, r.id
  `,
    [user.userId, date]
  );

  const [rules] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM rules ORDER BY sort_order, id"
  );

  return NextResponse.json({ success: true, data: rows, rules });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );

  const { date, scores } = (await req.json()) as {
    date: string;
    scores: { rule_id: number; score: number; violation_note?: string }[];
  };
  if (!date || !Array.isArray(scores)) {
    return NextResponse.json(
      { success: false, message: "参数错误" },
      { status: 400 }
    );
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const s of scores) {
      await conn.query(
        `
        INSERT INTO daily_scores (user_id, date, rule_id, score, violation_note)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE score = VALUES(score), violation_note = VALUES(violation_note)
      `,
        [user.userId, date, s.rule_id, s.score, s.violation_note || ""]
      );
    }
    await conn.commit();
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    await conn.rollback();
    const msg = error instanceof Error ? error.message : "保存失败";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  } finally {
    conn.release();
  }
}
