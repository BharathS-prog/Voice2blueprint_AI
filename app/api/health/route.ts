import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      service: "voice2blueprint-ai",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        status: "degraded",
        service: "voice2blueprint-ai",
        database: "error",
        error: error?.message || "Database check failed",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
