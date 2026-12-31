import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getAccessMode,
  setAccessMode,
  type AccessMode,
} from "@/lib/access-mode";
import {
  isAuthEnabled,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";

export async function GET() {
  const mode = await getAccessMode();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const authenticated = await verifySessionToken(token);

  return NextResponse.json({
    status: "ok",
    mode,
    authenticated,
    authEnabled: isAuthEnabled(),
  });
}

export async function POST(request: Request) {
  if (!isAuthEnabled()) {
    return NextResponse.json(
      {
        status: "error",
        error: "APP_PASSWORD belum diatur di environment server.",
      },
      { status: 400 }
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const authenticated = await verifySessionToken(token);

  if (!authenticated) {
    return NextResponse.json(
      {
        status: "error",
        error: "Silakan login dulu untuk mengubah mode akses.",
      },
      { status: 401 }
    );
  }

  let nextMode: AccessMode | null = null;
  try {
    const body = (await request.json()) as { mode?: unknown };
    if (body.mode === "public" || body.mode === "private") {
      nextMode = body.mode;
    }
  } catch {
    return NextResponse.json(
      { status: "error", error: "Payload tidak valid." },
      { status: 400 }
    );
  }

  if (!nextMode) {
    return NextResponse.json(
      { status: "error", error: "Mode harus 'public' atau 'private'." },
      { status: 400 }
    );
  }

  const result = await setAccessMode(nextMode);
  if (!result.ok) {
    return NextResponse.json(
      { status: "error", error: result.error },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "ok",
    mode: result.mode,
  });
}
