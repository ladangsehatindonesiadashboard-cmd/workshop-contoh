"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { STAGE_COLORS } from "@/lib/labels";
import { parseChannel, parseConversationStatus, parseCustomer, parseCustomerStage, parseDeal, parseFollowUp, parseMessage, parseRole, parseTicket, requireId } from "@/lib/parse";
import { failAction, raiseAction, refreshCrm, type ActionState } from "@/lib/actions/shared";

export async function createCustomerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    const customer = await (await crm()).createCustomer(session, parseCustomer(formData));
    refreshCrm();
    redirect(`/pelanggan/${customer.id}`);
  } catch (error) {
    return failAction(error);
  }
}
export async function updateCustomerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).updateCustomer(session, requireId(String(formData.get("id") ?? ""), "Pelanggan"), parseCustomer(formData));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function updateCustomerStageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).updateCustomerStage(session, requireId(String(formData.get("id") ?? ""), "Pelanggan"), parseCustomerStage(String(formData.get("stage") ?? "")));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function deleteCustomerAction(formData: FormData) {
  const session = await requireSession();
  try {
    await (await crm()).deleteCustomer(session, requireId(String(formData.get("id") ?? ""), "Pelanggan"));
    refreshCrm();
    redirect("/pelanggan");
  } catch (error) {
    raiseAction(error);
  }
}
export async function addNoteAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    const body = String(formData.get("body") ?? "").trim();
    if (body.length < 2) return { error: "Catatan minimal 2 karakter." };
    await (await crm()).addNote(session, requireId(String(formData.get("customerId") ?? ""), "Pelanggan"), body.slice(0, 5000));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function createConversationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    const id = await (await crm()).createConversation(session, { customerId: requireId(String(formData.get("customerId") ?? ""), "Pelanggan"), channel: parseChannel(String(formData.get("channel") ?? "in_app")), subject: String(formData.get("subject") ?? "").trim() || null });
    refreshCrm();
    redirect(`/kotak-masuk/${id}`);
  } catch (error) {
    return failAction(error);
  }
}
export async function sendMessageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    const message = parseMessage(formData);
    await (await crm()).sendMessage(session, message.conversationId, message.body, message.kind);
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function updateConversationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    const assignee = String(formData.get("assigneeId") ?? "");
    await (await crm()).updateConversation(session, requireId(String(formData.get("id") ?? ""), "Percakapan"), {
      status: formData.get("status") ? parseConversationStatus(String(formData.get("status"))) : undefined,
      assigneeId: formData.has("assigneeId") ? (assignee ? requireId(assignee, "Penanggung jawab") : null) : undefined,
    });
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function createDealAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).createDeal(session, parseDeal(formData));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function updateDealAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).updateDeal(session, requireId(String(formData.get("id") ?? ""), "Deal"), parseDeal(formData));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function moveDealAction(dealId: string, stageId: string): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).moveDeal(session, requireId(dealId, "Deal"), requireId(stageId, "Tahap"));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function deleteDealAction(formData: FormData) {
  const session = await requireSession();
  try {
    await (await crm()).deleteDeal(session, requireId(String(formData.get("id") ?? ""), "Deal"));
    refreshCrm();
  } catch (error) {
    raiseAction(error);
  }
}
export async function createTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    const id = await (await crm()).createTicket(session, parseTicket(formData));
    refreshCrm();
    redirect(`/tiket/${id}`);
  } catch (error) {
    return failAction(error);
  }
}
export async function updateTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).updateTicket(session, requireId(String(formData.get("id") ?? ""), "Tiket"), parseTicket(formData));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function deleteTicketAction(formData: FormData) {
  const session = await requireSession();
  try {
    await (await crm()).deleteTicket(session, requireId(String(formData.get("id") ?? ""), "Tiket"));
    refreshCrm();
    redirect("/tiket");
  } catch (error) {
    raiseAction(error);
  }
}
export async function createFollowUpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).createFollowUp(session, parseFollowUp(formData));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function completeFollowUpAction(formData: FormData) {
  const session = await requireSession();
  try {
    await (await crm()).completeFollowUp(session, requireId(String(formData.get("id") ?? ""), "Tindak lanjut"), String(formData.get("done") ?? "1") !== "0");
    refreshCrm();
  } catch (error) {
    raiseAction(error);
  }
}
export async function updateRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).updateProfileRole(session, requireId(String(formData.get("profileId") ?? ""), "Anggota"), parseRole(String(formData.get("role") ?? "")));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function updateOrganizationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).updateOrganization(session, String(formData.get("name") ?? ""));
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function regenerateInviteAction() {
  const session = await requireSession();
  try {
    await (await crm()).regenerateInvite(session);
    refreshCrm();
  } catch (error) {
    raiseAction(error);
  }
}
export async function createStageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).createStage(session, { name: String(formData.get("name") ?? ""), color: String(formData.get("color") ?? STAGE_COLORS[0]) });
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function updateStageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    await (await crm()).updateStage(session, requireId(String(formData.get("id") ?? ""), "Tahap"), { name: String(formData.get("name") ?? ""), color: String(formData.get("color") ?? "#2F6F4E"), isWon: formData.get("isWon") === "on", isLost: formData.get("isLost") === "on" });
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
export async function moveStageAction(formData: FormData) {
  const session = await requireSession();
  try {
    await (await crm()).moveStage(session, requireId(String(formData.get("id") ?? ""), "Tahap"), String(formData.get("direction") ?? "1") === "-1" ? -1 : 1);
    refreshCrm();
  } catch (error) {
    raiseAction(error);
  }
}
export async function deleteStageAction(formData: FormData) {
  const session = await requireSession();
  try {
    await (await crm()).deleteStage(session, requireId(String(formData.get("id") ?? ""), "Tahap"));
    refreshCrm();
  } catch (error) {
    raiseAction(error);
  }
}
export async function setGoalAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireSession();
  try {
    const digits = String(formData.get("target") ?? "").replace(/[^\d]/g, "");
    await (await crm()).setGoal(session, digits ? Number(digits) : 0);
    refreshCrm();
    return { ok: true };
  } catch (error) {
    return failAction(error);
  }
}
