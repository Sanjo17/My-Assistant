import { BottomNav } from "@/components/NavBar/BottomNav";
import { TopNav } from "@/components/NavBar/TopNav";

const RootLayout = ({ children }: LayoutProps<"/">) => {
  return (
    <div className="min-h-dvh bg-background">
      <TopNav />
      <main className="mx-auto min-h-dvh max-w-lg px-4 pt-[calc(4.5rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <BottomNav />
    </div>
  );
};

export default RootLayout;
