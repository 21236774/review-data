import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2/promise";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (id) {
    // 查单条
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT n.*, u.username 
       FROM trading_notes n
       JOIN users u ON n.user_id = u.id
       WHERE n.id = ? AND (n.visibility = 'public' OR n.user_id = ?)`,
      [id, user.userId]
    );
    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "内容不存在或无权查看" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: rows[0] });
  }

  // 查列表：自己的全部 + 别人的 public
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT n.*, u.username 
     FROM trading_notes n
     JOIN users u ON n.user_id = u.id
     WHERE n.visibility = 'public' OR n.user_id = ?
     ORDER BY n.created_at DESC`,
    [user.userId]
  );
  return NextResponse.json({ success: true, data: rows });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );
  }

  const { title, content, visibility } = await req.json();
  if (!title || !content) {
    return NextResponse.json(
      { success: false, message: "标题和内容不能为空" },
      { status: 400 }
    );
  }

  const vis = visibility === "private" ? "private" : "public";

  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO trading_notes (user_id, title, content, visibility) VALUES (?, ?, ?, ?)",
    [user.userId, title, content, vis]
  );

  return NextResponse.json({ success: true, id: result.insertId });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { success: false, message: "ID 不能为空" },
      { status: 400 }
    );
  }

  const { title, content, visibility } = await req.json();
  if (!title || !content) {
    return NextResponse.json(
      { success: false, message: "标题和内容不能为空" },
      { status: 400 }
    );
  }

  const vis = visibility === "private" ? "private" : "public";

  const [result] = await pool.query<ResultSetHeader>(
    "UPDATE trading_notes SET title = ?, content = ?, visibility = ? WHERE id = ? AND user_id = ?",
    [title, content, vis, id, user.userId]
  );

  if (result.affectedRows === 0) {
    return NextResponse.json(
      { success: false, message: "内容不存在或无权修改" },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, message: "未登录" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { success: false, message: "ID 不能为空" },
      { status: 400 }
    );
  }

  const [result] = await pool.query<ResultSetHeader>(
    "DELETE FROM trading_notes WHERE id = ? AND user_id = ?",
    [id, user.userId]
  );

  if (result.affectedRows === 0) {
    return NextResponse.json(
      { success: false, message: "内容不存在或无权删除" },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true });
}
