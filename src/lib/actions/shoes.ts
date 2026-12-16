"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { fromDisplayDistance } from "@/lib/units";
import { SHOE_TYPES, values } from "@/lib/options";
import type { UnitDistance } from "@/lib/types";
import { numOrNull, oneOf, str, type ActionState } from "./helpers";

export async function saveShoe(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireUser();
  const id = str(fd, "id");
  const unit = (oneOf(str(fd, "unit"), ["mi", "km"] as const) ?? "mi") as UnitDistance;
  const nickname = str(fd, "nickname");
  const shoe_type = oneOf(str(fd, "shoe_type"), values(SHOE_TYPES));
  if (!nickname) return { error: "Give this pair a nickname." };
  if (!shoe_type) return { error: "Choose a shoe type." };
  const starting = numOrNull(fd, "starting") ?? 0;
  const lifespan = numOrNull(fd, "lifespan") ?? (unit === "mi" ? 400 : 650);
  if (starting < 0 || lifespan <= 0) return { error: "Mileage values must be positive." };

  const row = {
    nickname,
    brand: str(fd, "brand"),
    model: str(fd, "model"),
    shoe_type,
    starting_km: Math.round(fromDisplayDistance(starting, unit) * 10) / 10,
    lifespan_km: Math.round(fromDisplayDistance(lifespan, unit) * 10) / 10,
    purchase_date: str(fd, "purchase_date"),
  };
  const { error } = id
    ? await supabase.from("shoes").update(row).eq("id", id)
    : await supabase.from("shoes").insert(row);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: id ? "Shoe updated." : "Shoe added to your rotation." };
}

export async function setShoeStatus(id: string, status: "active" | "retired") {
  const { supabase } = await requireUser();
  await supabase.from("shoes").update({ status }).eq("id", id);
  revalidatePath("/", "layout");
}

export async function deleteShoe(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("shoes").delete().eq("id", id);
  revalidatePath("/", "layout");
}
