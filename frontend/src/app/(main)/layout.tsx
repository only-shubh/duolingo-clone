import { NavShell } from "@/components/NavShell";
import type { ReactNode } from "react";

export default function MainLayout({ children }: { children: ReactNode }) {
  return <NavShell>{children}</NavShell>;
}
