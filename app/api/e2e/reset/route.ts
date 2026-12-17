import { NextResponse } from "next/server";

import { USE_MOCK_DB } from "@/lib/mock-mode";
import { MockDB } from "@/db/mocks/query-builder";

/**
 * Reset dos dados mock entre testes E2E.
 * Só existe quando o servidor é arrancado com E2E_TEST_MODE=1 em modo mock.
 */
export async function POST() {
  if (process.env.E2E_TEST_MODE !== "1" || !USE_MOCK_DB) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  MockDB.reset();
  MockDB.init();

  return NextResponse.json({ ok: true });
}
