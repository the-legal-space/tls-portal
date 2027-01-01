import { Suspense } from "react";
import { LawyerNav } from "@/components/lawyer-nav";
import { TopBar } from "@/components/top-bar";
import { getMenu } from "@/lib/notices";

export default function LawyerLayout({ children }: LayoutProps<"/">) {
  return (
    // 24px on every side, but the side menu touches the left, top and bottom edges. On phones the bottom also leaves room for the bar, with 24px above it.
    <div className="flex gap-6 p-6 pb-[calc(max(1.5rem,env(safe-area-inset-bottom))+5.75rem)] md:py-0 md:pl-0">
      <div className="contents print:hidden"><Suspense fallback={<div className="sticky top-0 hidden h-dvh w-20 shrink-0 bg-ink md:block lg:w-60" />}>
        <Nav />
      </Suspense></div>
      <div className="min-w-0 flex-1 md:py-6">
        <div className="contents print:hidden"><Suspense fallback={<div className="mb-8 h-11 md:float-right md:mb-0" />}>
          <Top />
        </Suspense></div>
        <main>{children}</main>
      </div>
    </div>
  );
}

async function Nav() {
  const menu = await getMenu();
  if (!menu) return null;
  const { team, admin, manyFirms, needUpdate, small } = menu;
  return <LawyerNav {...{ team, admin, manyFirms, needUpdate, small }} />;
}

async function Top() {
  const menu = await getMenu();
  return menu && <TopBar person={menu.person} firmName={menu.firmName} unread={menu.unread} />;
}
