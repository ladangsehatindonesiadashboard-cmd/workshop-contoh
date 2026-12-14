import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";

export type ActionState = { ok?: boolean; error?: string } | null;

export function refreshCrm() {
  revalidatePath("/dasbor");
  revalidatePath("/pelanggan", "layout");
  revalidatePath("/kotak-masuk", "layout");
  revalidatePath("/pipeline");
  revalidatePath("/tiket", "layout");
  revalidatePath("/pengaturan");
}

export function failAction(error: unknown): ActionState {
  unstable_rethrow(error);
  console.error(error);
  return { error: error instanceof Error ? error.message : "Terjadi kesalahan." };
}

export function raiseAction(error: unknown): never {
  const result = failAction(error);
  throw new Error(result?.error ?? "Terjadi kesalahan.");
}
