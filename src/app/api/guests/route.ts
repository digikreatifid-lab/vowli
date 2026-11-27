import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { z } from "zod";
import {
  GET as getInvitationGuests,
  POST as postInvitationGuests,
} from "@/app/api/invitations/[id]/guests/route";

const querySchema = z.string().uuid();
const postSchema = z.object({
  invitation_id: z.string().uuid(),
  raw_names: z.string().min(1).max(8000),
});

export async function GET(request: Request) {
  const invitationId = new URL(request.url).searchParams.get("invitation_id") ?? "";
  const validId = querySchema.safeParse(invitationId);
  if (!validId.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "invitation_id wajib berupa UUID valid." } },
      { status: 400 },
    );
  }

  return getInvitationGuests(request, {
    params: Promise.resolve({ id: validId.data }),
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Payload JSON tidak valid." } },
      { status: 400 },
    );
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Parameter tamu tidak valid." } },
      { status: 400 },
    );
  }

  const forwardedReq = new Request(request.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ raw_names: parsed.data.raw_names }),
  });

  return postInvitationGuests(forwardedReq, {
    params: Promise.resolve({ id: parsed.data.invitation_id }),
  });
}
