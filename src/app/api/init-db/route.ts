import { initDatabase } from "@/lib/init-db";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    await initDatabase();
    return NextResponse.json({
      success: true,
      message: "数据库初始化成功，默认7条纪律已插入",
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "初始化失败";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
