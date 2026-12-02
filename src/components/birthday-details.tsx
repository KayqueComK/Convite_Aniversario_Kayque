"use client";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import {
  ArrowUp,
  CalendarPlus,
  Check,
  Loader2,
  MailCheck,
  MapPin,
  MessageCircle,
  PencilLine,
  Share2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const EVENT_TARGET = new Date("2026-12-03T19:00:00-03:00").getTime();
const STORAGE_KEY = "kayque-22-rsvp";

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  status: "upcoming" | "today" | "past";
};

type RsvpEntry = {
  name: string;
  attending: boolean;
  guests: number;
  note: string;
  submittedAt: string;
  emailSent?: boolean;
};

function computeTimeLeft(): TimeLeft {
  const now = Date.now();
  const diff = EVENT_TARGET - now;

  if (diff <= 0) {
    const fourHoursMs = 4 * 60 * 60 * 1000;
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      status: diff > -fourHoursMs ? "today" : "past",
    };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, status: "upcoming" };
}

function downloadCalendarIcs() {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kayque Alberto//Convite 22 Anos//PT-BR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:kayque-22-anos-20261203@convite.local",
    "DTSTAMP:20261130T120000Z",
    "DTSTART;TZID=America/Sao_Paulo:20261203T190000",
    "DTEND;TZID=America/Sao_Paulo:20261203T230000",
    "SUMMARY:Aniversário de 22 Anos — Kayque Alberto",
    "LOCATION:Ragun Sushi Bar",
    "DESCRIPTION:Comemoração dos 22 anos de Kayque Alberto no Ragun Sushi Bar, às 19h00.",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "aniversario-kayque-22-anos.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type BirthdayDetailsProps = {
  onReplay?: () => void;
};

export function BirthdayDetails({ onReplay }: BirthdayDetailsProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => computeTimeLeft());
  const [copied, setCopied] = useState(false);

  const [savedRsvp, setSavedRsvp] = useState<RsvpEntry | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as RsvpEntry) : null;
    } catch {
      return null;
    }
  });
  const [editing, setEditing] = useState(() => !savedRsvp);
  const [name, setName] = useState(() => savedRsvp?.name ?? "");
  const [attending, setAttending] = useState(() => savedRsvp?.attending ?? true);
  const [guests, setGuests] = useState(() => savedRsvp?.guests ?? 0);
  const [note, setNote] = useState(() => savedRsvp?.note ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft(computeTimeLeft());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function handleShare() {
    const shareData = {
      title: "Convite — Kayque Alberto · 22 Anos",
      text: "Você está convidado para comemorar os 22 anos de Kayque Alberto! Quinta-feira, 03/12/2026, às 19h00 no Ragun Sushi Bar.",
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch {
      // Fallback to clipboard when native share is dismissed or unavailable
    }

    try {
      await navigator.clipboard.writeText(
        `${shareData.text} ${window.location.href}`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const trimmed = name.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          attending,
          guests: attending ? guests : 0,
          note: note.trim(),
        }),
      });

      if (!response.ok) {
        let errorMessage =
          "Não foi possível enviar a confirmação por e-mail. Tente novamente.";
        try {
          const body = (await response.json()) as { error?: string };
          if (body?.error) errorMessage = body.error;
        } catch {
          // Ignore malformed error body
        }
        setSubmitError(errorMessage);
        return;
      }

      const entry: RsvpEntry = {
        name: trimmed,
        attending,
        guests: attending ? guests : 0,
        note: note.trim(),
        submittedAt: new Date().toLocaleDateString("pt-BR"),
        emailSent: true,
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
      } catch {
        // Ignore storage quota errors
      }
      setSavedRsvp(entry);
      setEditing(false);
    } catch {
      setSubmitError(
        "Falha de conexão ao enviar sua confirmação. Verifique sua internet e tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappMessage = savedRsvp
    ? encodeURIComponent(
        savedRsvp.attending
          ? `Oi Kayque! Aqui é ${savedRsvp.name}. Confirmo minha presença no seu aniversário de 22 anos dia 03/12 às 19h no Ragun Sushi Bar${
              savedRsvp.guests > 0
                ? ` (+${savedRsvp.guests} acompanhante${savedRsvp.guests > 1 ? "s" : ""})`
                : ""
            }.${savedRsvp.note ? ` Obs: ${savedRsvp.note}` : ""}`
          : `Oi Kayque! Aqui é ${savedRsvp.name}. Infelizmente não conseguirei ir no dia 03/12, mas desejo um feliz aniversário de 22 anos!${
              savedRsvp.note ? ` ${savedRsvp.note}` : ""
            }`,
      )
    : "";

  return (
    <div
      id="detalhes"
      className="text-center text-[#3c3a32] select-text"
      style={
        {
          fontFamily: "var(--font-sans)",
          "--spacing": "calc(0.25rem * var(--li-card-scale, 1))",
        } as CSSProperties
      }
    >
      {/* Ornamental Divider */}
      <div className="flex items-center justify-center gap-3 my-2">
        <span className="h-px w-12 bg-[#d4c7ad]" />
        <span className="text-[length:calc(11px*var(--li-card-scale,1))] text-[#a38c6e]">✦</span>
        <span className="h-px w-12 bg-[#d4c7ad]" />
      </div>

      {/* Contagem Regressiva */}
      <div className="mt-6">
        <p className="text-[length:calc(9.5px*var(--li-card-scale,1))] uppercase tracking-[0.24em] text-[#8f8168] mb-3">
          {timeLeft.status === "upcoming"
            ? "Contagem Regressiva"
            : timeLeft.status === "today"
              ? "É hoje — Nos vemos às 19h00"
              : "Celebração Realizada"}
        </p>

        <div className="grid grid-cols-4 gap-2">
          {[
            { value: timeLeft.days, label: "Dias" },
            { value: timeLeft.hours, label: "Horas" },
            { value: timeLeft.minutes, label: "Min" },
            { value: timeLeft.seconds, label: "Seg" },
          ].map((unit) => (
            <div
              key={unit.label}
              className="py-2 px-1 border border-[#d4c7ad]/80 bg-[#fffdf7]/60 rounded-[2px]"
            >
              <div
                className="text-[length:calc(22px*var(--li-card-scale,1))] leading-none font-normal text-[#3c3a32] tabular-nums"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {String(unit.value).padStart(2, "0")}
              </div>
              <div className="text-[length:calc(8.5px*var(--li-card-scale,1))] uppercase tracking-[0.16em] text-[#8f8168] mt-1">
                {unit.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Onde & Quando */}
      <div className="mt-7 pt-6 border-t border-[#d4c7ad]/70">
        <p className="text-[length:calc(9.5px*var(--li-card-scale,1))] uppercase tracking-[0.24em] text-[#94533f] mb-1.5">
          Onde &amp; Quando
        </p>
        <h3
          className="text-[length:calc(24px*var(--li-card-scale,1))] font-normal text-[#3c3a32] leading-tight"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Ragun Sushi Bar
        </h3>
        <p className="text-[length:calc(11.5px*var(--li-card-scale,1))] text-[#686254] mt-1 leading-relaxed">
          Quinta-feira, 03 de Dezembro de 2026 · 19h00
        </p>
        <p className="text-[length:calc(11.5px*var(--li-card-scale,1))] text-[#686254] mt-2.5 leading-relaxed max-w-[calc(270px*var(--li-card-scale,1))] mx-auto">
          Preparei uma noite especial com boa gastronomia japonesa, drinks e as
          pessoas que fazem parte da minha história.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={downloadCalendarIcs}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 border border-[#cfc4ae] bg-[#fffdf7]/70 hover:bg-[#efeadd] text-[#3c3a32] text-[length:calc(11.5px*var(--li-card-scale,1))] font-medium rounded-[2px] transition-colors cursor-pointer"
          >
            <CalendarPlus className="w-3.5 h-3.5 text-[#94533f]" />
            Adicionar ao Calendário
          </button>

          <div className="grid grid-cols-2 gap-2">
            <a
              href="https://www.google.com/maps/search/?api=1&query=Ragun+Sushi+Bar"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 border border-[#cfc4ae] bg-[#fffdf7]/70 hover:bg-[#efeadd] text-[#3c3a32] text-[length:calc(11px*var(--li-card-scale,1))] font-medium rounded-[2px] transition-colors no-underline"
            >
              <MapPin className="w-3.5 h-3.5 text-[#94533f] shrink-0" />
              Google Maps
            </a>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 border border-[#cfc4ae] bg-[#fffdf7]/70 hover:bg-[#efeadd] text-[#3c3a32] text-[length:calc(11px*var(--li-card-scale,1))] font-medium rounded-[2px] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  Copiado!
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#94533f] shrink-0" />
                  Compartilhar
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* RSVP */}
      <div className="mt-7 pt-6 border-t border-[#d4c7ad]/70">
        <p className="text-[length:calc(9.5px*var(--li-card-scale,1))] uppercase tracking-[0.24em] text-[#94533f] mb-1">
          RSVP
        </p>
        <h3
          className="text-[length:calc(24px*var(--li-card-scale,1))] font-normal text-[#3c3a32] leading-tight"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Confirme sua Presença
        </h3>
        <p className="text-[length:calc(11px*var(--li-card-scale,1))] text-[#686254] mt-1 mb-4">
          Ajude a reservar a mesa no Ragun Sushi Bar.
        </p>

        {!editing && savedRsvp ? (
          <div className="space-y-3">
            <div className="p-4 border border-[#d4c7ad] bg-[#fffdf7]/75 rounded-[2px]">
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#94533f]/15 text-[#94533f] mb-2">
                {savedRsvp.emailSent ? (
                  <MailCheck className="w-4 h-4" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
              </div>
              <p
                className="text-[length:calc(20px*var(--li-card-scale,1))] font-normal text-[#3c3a32] leading-snug"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {savedRsvp.attending
                  ? `Presença confirmada, ${savedRsvp.name}!`
                  : `Resposta registrada, ${savedRsvp.name}.`}
              </p>
              <p className="text-[length:calc(11px*var(--li-card-scale,1))] text-[#686254] mt-1.5 leading-relaxed">
                {savedRsvp.attending
                  ? `Dia 03/12/2026 às 19h00 no Ragun Sushi Bar${
                      savedRsvp.guests > 0
                        ? ` (+${savedRsvp.guests} acompanhante${savedRsvp.guests > 1 ? "s" : ""})`
                        : ""
                    }.`
                  : "Sentiremos sua falta, obrigado por avisar!"}
              </p>
              {savedRsvp.emailSent ? (
                <p className="text-[length:calc(10px*var(--li-card-scale,1))] uppercase tracking-[0.14em] text-[#2f6b47] mt-2 font-medium">
                  Confirmação enviada por e-mail para o Kayque.
                </p>
              ) : null}
              {savedRsvp.note ? (
                <p className="text-[length:calc(10.5px*var(--li-card-scale,1))] italic text-[#8f8168] mt-2.5 pt-2 border-t border-[#d4c7ad]/60">
                  &ldquo;{savedRsvp.note}&rdquo;
                </p>
              ) : null}
            </div>

            <a
              href={`https://wa.me/?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-[2px] bg-[#94533f] hover:bg-[#7f4432] text-[#faf9f0] text-[length:calc(11.5px*var(--li-card-scale,1))] font-medium transition-colors no-underline"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Enviar para Kayque no WhatsApp
            </a>

            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-[length:calc(11px*var(--li-card-scale,1))] text-[#686254] hover:text-[#3c3a32] border-b border-[#b9ad96]/70 cursor-pointer"
            >
              <PencilLine className="w-3 h-3" />
              Alterar resposta
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="text-left space-y-3.5">
            <div>
              <label
                htmlFor="guest-name"
                className="block text-[length:calc(9.5px*var(--li-card-scale,1))] uppercase tracking-[0.18em] text-[#8f8168] mb-1"
              >
                Seu nome completo
              </label>
              <input
                id="guest-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Mariana Silva"
                className="w-full rounded-[2px] border border-[#d6ccb7] bg-[#fffdf7] px-3 py-2 text-[length:calc(12px*var(--li-card-scale,1))] text-[#3c3a32] placeholder:text-[#a69b86] outline-none focus:border-[#94533f] transition-colors"
              />
            </div>

            <div>
              <span className="block text-[length:calc(9.5px*var(--li-card-scale,1))] uppercase tracking-[0.18em] text-[#8f8168] mb-1">
                Você vai comparecer?
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAttending(true)}
                  className={cn(
                    "py-2 px-2 rounded-[2px] border text-[length:calc(11px*var(--li-card-scale,1))] font-medium transition-colors cursor-pointer",
                    attending
                      ? "bg-[#94533f] border-[#94533f] text-[#faf9f0]"
                      : "border-[#d6ccb7] bg-[#fffdf7]/60 text-[#686254]",
                  )}
                >
                  Vou comemorar!
                </button>
                <button
                  type="button"
                  onClick={() => setAttending(false)}
                  className={cn(
                    "py-2 px-2 rounded-[2px] border text-[length:calc(11px*var(--li-card-scale,1))] font-medium transition-colors cursor-pointer",
                    !attending
                      ? "bg-[#94533f] border-[#94533f] text-[#faf9f0]"
                      : "border-[#d6ccb7] bg-[#fffdf7]/60 text-[#686254]",
                  )}
                >
                  Não poderei ir
                </button>
              </div>
            </div>

            {attending ? (
              <div>
                <span className="block text-[length:calc(9.5px*var(--li-card-scale,1))] uppercase tracking-[0.18em] text-[#8f8168] mb-1">
                  Acompanhantes
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 0, label: "Só eu" },
                    { value: 1, label: "+1" },
                    { value: 2, label: "+2" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setGuests(option.value)}
                      className={cn(
                        "py-1.5 px-2 rounded-[2px] border text-[length:calc(11px*var(--li-card-scale,1))] transition-colors cursor-pointer",
                        guests === option.value
                          ? "border-[#94533f] bg-[#94533f]/10 text-[#3c3a32] font-medium"
                          : "border-[#d6ccb7] bg-[#fffdf7]/60 text-[#686254]",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="guest-note"
                className="block text-[length:calc(9.5px*var(--li-card-scale,1))] uppercase tracking-[0.18em] text-[#8f8168] mb-1"
              >
                Recado para o Kayque (opcional)
              </label>
              <textarea
                id="guest-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mensagem ou restrição alimentar..."
                className="w-full rounded-[2px] border border-[#d6ccb7] bg-[#fffdf7] px-3 py-2 text-[length:calc(12px*var(--li-card-scale,1))] text-[#3c3a32] placeholder:text-[#a69b86] outline-none focus:border-[#94533f] transition-colors resize-none"
              />
            </div>

            {submitError ? (
              <p
                role="alert"
                className="text-[length:calc(11px*var(--li-card-scale,1))] text-[#94533f] bg-[#94533f]/10 border border-[#94533f]/30 rounded-[2px] px-3 py-2 leading-relaxed"
              >
                {submitError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-[#94533f] hover:bg-[#7f4432] disabled:opacity-70 text-[#faf9f0] text-[length:calc(12px*var(--li-card-scale,1))] font-medium tracking-wide transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Enviando confirmação...
                </>
              ) : (
                "Confirmar Resposta"
              )}
            </button>
          </form>
        )}
      </div>

      {/* Fechamento da Carta */}
      <div className="mt-7 pt-5 border-t border-[#d4c7ad]/70">
        <p
          className="text-[length:calc(14px*var(--li-card-scale,1))] italic text-[#8f8168]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Com carinho, Kayque Alberto · 22 Anos
        </p>
        {onReplay ? (
          <button
            type="button"
            onClick={onReplay}
            className="mt-3 inline-flex items-center gap-1.5 text-[length:calc(10.5px*var(--li-card-scale,1))] uppercase tracking-[0.16em] text-[#8f8168] hover:text-[#3c3a32] border-b border-[#b9ad96]/70 pb-0.5 cursor-pointer"
          >
            <ArrowUp className="w-3 h-3" />
            Rever abertura do envelope
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default BirthdayDetails;
