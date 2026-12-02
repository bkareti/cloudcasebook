import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <EmptyState title="Page not found">
      <Link className="text-brand-700 underline" href="/">
        Go home
      </Link>
    </EmptyState>
  );
}
