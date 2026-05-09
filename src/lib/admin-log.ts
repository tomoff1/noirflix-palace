import { supabase } from "@/integrations/supabase/client";

export async function logAdminAction(action: string, targetType?: string, targetId?: string, details?: any) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("admin_logs").insert({
    admin_id: user.id,
    action,
    target_type: targetType ?? null,
    target_id: targetId ?? null,
    details: details ?? null,
  });
}
