import { createFileRoute } from "@tanstack/react-router";
import LingoScan from "@/components/LingoScan";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return <LingoScan />;
}
