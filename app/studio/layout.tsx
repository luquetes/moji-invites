import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

export default function StudioRootLayout({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-6xl px-4 py-8 sm:px-5 sm:py-10">{children}</div>;
}
