export function isDemoMode() {
  const flag = process.env.NEXT_PUBLIC_DEMO_MODE;
  if (flag === "true") return true;
  if (flag === "false") return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  if (!url || !key) return true;
  if (url.includes("your-project") || key.includes("your-anon")) return true;
  return false;
}

export const DEMO_COOKIE = "lsi_demo_uid";
