"use client";

import { useState } from "react";
import AppNavbar from "./AppNavbar";
import AppSidebar from "./AppSidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleMobileSidebar = () => setMobileSidebarOpen((prev) => !prev);
  const closeMobileSidebar = () => setMobileSidebarOpen(false);

  return (
    <div className="flex h-dvh overflow-hidden">
      <AppSidebar
        mobileOpen={mobileSidebarOpen}
        onMobileClose={closeMobileSidebar}
      />
      <div className="flex-1 min-w-0 overflow-y-auto [scrollbar-gutter:stable]">
        <AppNavbar onMenuToggle={toggleMobileSidebar} />
        <main className="py-5 lg:pt-0 px-3 sm:px-5 pb-20">{children}</main>
      </div>
    </div>
  );
}
