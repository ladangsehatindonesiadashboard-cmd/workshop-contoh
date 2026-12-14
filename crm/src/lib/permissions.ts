import type { Role } from "@/lib/types";

export function canManageDeals(role: Role) {
  return role === "admin" || role === "sales";
}
export function canDeleteCustomers(role: Role) {
  return role === "admin";
}
export function canDeleteTickets(role: Role) {
  return role === "admin";
}
export function canManageSettings(role: Role) {
  return role === "admin";
}
