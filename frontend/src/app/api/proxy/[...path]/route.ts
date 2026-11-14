import { NextRequest, NextResponse } from "next/server";

const BACKEND_BASE_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const targetPath = path.join("/");
  const searchParams = request.nextUrl.searchParams.toString();
  const url = `${BACKEND_BASE_URL}/api/${targetPath}${searchParams ? `?${searchParams}` : ""}`;

  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: {
        "Accept": "application/json",
      },
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      {
        detail: `Backend proxy connection error: ${err.message || "Failed to reach Python service"}`,
        offline: true,
      },
      { status: 503 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const targetPath = path.join("/");
  const url = `${BACKEND_BASE_URL}/api/${targetPath}`;

  try {
    const body = await request.json().catch(() => ({}));
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json(
      {
        detail: `Backend proxy connection error: ${err.message || "Failed to reach Python service"}`,
        offline: true,
      },
      { status: 503 }
    );
  }
}
