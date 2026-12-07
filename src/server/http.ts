import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function badRequest(message: string, details?: unknown) {
  return NextResponse.json({ error: message, ...(details ? { details } : {}) }, { status: 400 });
}

export function unauthorized() {
  return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
}

export function forbidden() {
  return NextResponse.json({ error: "You do not have permission to access this resource." }, { status: 403 });
}

export function internalError() {
  return NextResponse.json({ error: "An unexpected server error occurred." }, { status: 500 });
}

export function validationError(error: ZodError) {
  return badRequest("The submitted data is invalid.", error.issues);
}
