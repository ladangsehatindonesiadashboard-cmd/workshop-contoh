import { inJakartaMonth, isDueByEndOfToday } from "@/lib/format";
import type { ConversationListItem, CustomerStage, DashboardData, FollowUpItem, PipelineStage } from "@/lib/types";

export function buildDashboard(input: {
  customers: { stage: CustomerStage }[];
  deals: { stageId: string; valueIdr: number; closedAt: string | null }[];
  stages: PipelineStage[];
  followUps: FollowUpItem[];
  conversations: ConversationListItem[];
  goalTarget: number;
  now?: Date;
}): DashboardData {
  const now = input.now ?? new Date();
  const stageById = new Map(input.stages.map((stage) => [stage.id, stage]));
  const openDeals = input.deals.filter((deal) => {
    const stage = stageById.get(deal.stageId);
    return stage && !stage.isWon && !stage.isLost;
  });
  const wonThisMonth = input.deals
    .filter((deal) => stageById.get(deal.stageId)?.isWon && inJakartaMonth(deal.closedAt, now))
    .reduce((sum, deal) => sum + deal.valueIdr, 0);
  const due = input.followUps
    .filter((item) => isDueByEndOfToday(item.dueAt, item.completedAt, now))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return {
    stats: {
      customers: input.customers.length,
      leads: input.customers.filter((customer) => customer.stage === "prospek").length,
      buyers: input.customers.filter((customer) => customer.stage === "pembeli").length,
      visitors: input.customers.filter((customer) => customer.stage === "pengunjung").length,
      openDeals: openDeals.length,
      pipelineValue: openDeals.reduce((sum, deal) => sum + deal.valueIdr, 0),
      wonThisMonth,
      dueFollowUps: due.length,
      goalTarget: input.goalTarget,
    },
    due: due.slice(0, 6),
    conversations: [...input.conversations].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt)).slice(0, 5),
    stages: [...input.stages]
      .sort((a, b) => a.position - b.position)
      .map((stage) => {
        const rows = input.deals.filter((deal) => deal.stageId === stage.id);
        return {
          id: stage.id,
          name: stage.name,
          color: stage.color,
          count: rows.length,
          value: rows.reduce((sum, deal) => sum + deal.valueIdr, 0),
          isWon: stage.isWon,
          isLost: stage.isLost,
        };
      }),
  };
}
