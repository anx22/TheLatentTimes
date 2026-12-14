import { NextResponse, type NextRequest } from "next/server";
import { runtimeEnv, privateHost } from "@/lib/runtime-env";
import { accessDenied, authenticate } from "@/lib/private-access";

export async function proxy(request: NextRequest) {
  if (!privateHost) return NextResponse.next();
  const config = runtimeEnv();
  if (!await authenticate(request, config)) return accessDenied(config);
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/((?!_next/static).*)"] };
