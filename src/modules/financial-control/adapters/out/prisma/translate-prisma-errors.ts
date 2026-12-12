import {
  ApplicationConflictError,
  ApplicationNotFoundError,
} from "../../../application/errors.ts";

export async function translatePrismaErrors<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? error.code
        : undefined;

    if (code === "P2025") throw new ApplicationNotFoundError();
    if (["P2002", "P2003", "P2014"].includes(String(code))) {
      throw new ApplicationConflictError();
    }

    throw error;
  }
}
