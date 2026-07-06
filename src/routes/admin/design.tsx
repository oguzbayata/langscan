import { createFileRoute } from "@tanstack/react-router";
import { AdminDesign } from "@/components/admin/AdminDesign";

export const Route = createFileRoute("/admin/design")({
  component: AdminDesign,
});
