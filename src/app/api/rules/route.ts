import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2/promise";

export async function GET() {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );

  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM rules ORDER BY sort_order, id"
  );
  return NextResponse.json({ success: true, data: rows });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin)
    return NextResponse.json(
      { success: false, message: "无权限" },
      { status: 403 }
    );

  const { title, sort_order = 0 } = await req.json();
  if (!title)
    return NextResponse.json(
      { success: false, message: "纪律内容必填" },
      { status: 400 }
    );

  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO rules (title, sort_order) VALUES (?, ?)",
    [title, sort_order]
  );
  return NextResponse.json({
    success: true,
    data: { id: result.insertId, title, sort_order },
  });
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin)
    return NextResponse.json(
      { success: false, message: "无权限" },
      { status: 403 }
    );

  const { id, title, sort_order } = await req.json();
  if (!id || !title)
    return NextResponse.json(
      { success: false, message: "参数错误" },
      { status: 400 }
    );

  await pool.query("UPDATE rules SET title = ?, sort_order = ? WHERE id = ?", [
    title,
    sort_order,
    id,
  ]);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin)
    return NextResponse.json(
      { success: false, message: "无权限" },
      { status: 403 }
    );

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id)
    return NextResponse.json(
      { success: false, message: "ID必填" },
      { status: 400 }
    );

  await pool.query("DELETE FROM rules WHERE id = ?", [id]);
  return NextResponse.json({ success: true });
}
