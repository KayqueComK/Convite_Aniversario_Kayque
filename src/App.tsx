import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { LeInviteOpeningDemo } from "@/components/demo";
import { cn } from "@/lib/utils";

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const isDark = theme === "dark";

  return (
    <div
      className={cn(
        "min-h-screen transition-colors duration-300",
        isDark ? "dark bg-[#1b1b19] text-[#e9e2d5]" : "bg-[#f5f3e8] text-[#343430]",
      )}
    >
      {/* Minimalist floating theme switch */}
      <button
        type="button"
        onClick={() => setTheme((prev) => (prev === "light" ? "dark" : "light"))}
        aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
        title={isDark ? "Tema claro" : "Tema escuro"}
        className={cn(
          "fixed top-4 right-4 z-50 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer shadow-sm",
          isDark
            ? "border-[#433d33] bg-[#25231f]/85 text-[#e9e2d5] hover:bg-[#302e2a]"
            : "border-[#d8ceba] bg-[#faf9f0]/85 text-[#4b483f] hover:bg-[#efeadd]",
        )}
      >
        {isDark ? <Sun className="w-3.5 h-3.5 text-[#d99e7d]" /> : <Moon className="w-3.5 h-3.5 text-[#94533f]" />}
        <span>{isDark ? "Claro" : "Escuro"}</span>
      </button>

      <main>
        <LeInviteOpeningDemo theme={theme} />
      </main>
    </div>
  );
}

export default App;
