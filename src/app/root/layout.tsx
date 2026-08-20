import { BottomNav } from "@/components/NavBar/BottomNav";
import { TopNav } from "@/components/NavBar/TopNav";

 const RootLayout = ({ children }: LayoutProps<"/">) => {
  return <div className="">
    <TopNav/>
    <main className="py-15! bg-surface-3 h-full px-2! min-h-screen overflow-auto">
    {children}
    </main>
    <BottomNav/>
    </div>;
};

export default RootLayout;
