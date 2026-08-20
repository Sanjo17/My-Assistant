import { BottomNav } from "@/components/NavBar/BottomNav";
import { TopNav } from "@/components/NavBar/TopNav";

 const RootLayout = ({ children }: LayoutProps<"/">) => {
  return <div className="min-h-dvh bg-background">
    <TopNav/>
    <main className="py-20! bg-surface-3 h-full px-2!">
    {children}
    </main>
    <BottomNav/>
    </div>;
};

export default RootLayout;
