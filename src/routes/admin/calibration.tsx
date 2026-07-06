import { createFileRoute } from "@tanstack/react-router";
import { AdminCalibration } from "@/components/admin/AdminCalibration";

export const Route = createFileRoute("/admin/calibration")({
  component: AdminCalibration,
});
