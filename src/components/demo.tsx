"use client";
import gsap from "gsap";
import ScrollToPlugin from "gsap/ScrollToPlugin";
import ScrollSmoother from "gsap/ScrollSmoother";
import { LeInviteOpening } from "@/components/ui/le-invite-scroll-to-unwrap";
import { BirthdayDetails } from "@/components/birthday-details";

gsap.registerPlugin(ScrollToPlugin);

export type LeInviteOpeningDemoProps = {
  theme?: "auto" | "light" | "dark";
};

export function LeInviteOpeningDemo({ theme = "auto" }: LeInviteOpeningDemoProps) {
  return (
    <div style={{ width: "100%", minWidth: 0 }}>
      <LeInviteOpening
        theme={theme}
        fontFamily="'Cormorant Garamond', Georgia, serif"
        monogram="Kayque · 22"
        vellumTitle="Kayque Alberto"
        vellumSubtitle="22 ANOS · 03.12.2026"
        cardWordmark="XXII · ANOS"
        eyebrow="Convite de Aniversário"
        headline={
          <>
            Kayque
            <br />
            Alberto
          </>
        }
        ageLabel="22 Anos"
        message="Você está convidado para celebrar comigo mais um ano de vida em uma noite especial."
        eventDetails={[
          { label: "Data", value: "Quinta-feira, 03/12/2026" },
          { label: "Horário", value: "19h00" },
          { label: "Local", value: "Ragun Sushi Bar" },
        ]}
        signature="Espero por você!"
        scrollUnwrapLabel="Role devagar para desatar o laço"
        scrollOpenLabel="Role devagar para abrir o convite"
        scrollReadLabel="Role para ampliar e ler a carta"
        skipLabel="Ler o convite"
        replayLabel="Ver novamente"
        extraContent={
          <BirthdayDetails
            onReplay={() => {
              const smoother = ScrollSmoother.get();
              if (smoother) {
                smoother.scrollTo(0, true);
              } else if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                gsap.to(window, { scrollTo: 0, duration: 1.0, ease: "power3.inOut", overwrite: "auto" });
              } else {
                window.scrollTo({ top: 0, behavior: "instant" });
              }
            }}
          />
        }
        ariaLabel="Convite de aniversário de 22 anos de Kayque Alberto"
      />
    </div>
  );
}

export default LeInviteOpeningDemo;
