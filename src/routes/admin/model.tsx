import { createFileRoute } from "@tanstack/react-router";
import { AdminModel } from "@/components/admin/AdminModel";

export const Route = createFileRoute("/admin/model")({
  component: AdminModel,
});
