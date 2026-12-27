"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useLocale } from "@/lib/locale-context"

export default function Home() {
  const { t } = useLocale()
  // Both tiles share one size; a long single word ("Присоединиться") needs a smaller one to stay inside the tile
  const tileTitleSize = t("homeJoinTable").split(" ").some((w) => w.length > 12)
    ? "text-[clamp(18px,6vw,24px)] md:text-[22px]"
    : "text-2xl md:text-[26px]"

  return (
    <div className="flex-1 flex flex-col">
      {/* Mobile: equal rows above and below keep the buttons in the vertical center of the screen. Desktop: the block sits slightly above the center (free space split 1:2) */}
      <section className="flex-1 w-full max-w-[1280px] mx-auto px-4 pt-10 pb-8 md:px-8 md:py-3 grid grid-rows-[1fr_auto_1fr] md:flex md:flex-col md:before:content-[''] md:before:flex-[1] md:after:content-[''] md:after:flex-[2] gap-7">
        <h1 className="m-0 self-start font-display font-extrabold text-[clamp(44px,14vw,60px)] md:text-[clamp(56px,9vw,136px)] leading-[0.92] tracking-[-0.03em]">
          {t("heroLine1")}
          <br />
          <span className="text-bp-accent">{t("heroLine2")}</span>
        </h1>

        <div className="flex flex-col md:grid md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-2.5 md:gap-3 md:max-w-[620px]">
          <Link
            href="/create-game"
            className="flex flex-col justify-between gap-7 md:gap-10 p-5 md:p-6 rounded-[20px] bg-bp-accent text-bp-bg md:min-h-[150px] hover:bg-bp-accentHover transition-colors"
          >
            <span className="flex justify-between items-center">
              <span className="font-mono text-[11px] md:text-xs tracking-[0.12em] uppercase">{t("homeNewGame")}</span>
              <ArrowRight size={22} />
            </span>
            <span className={`font-display font-bold tracking-[-0.01em] ${tileTitleSize}`}>{t("homeCreateTable")}</span>
          </Link>
          <Link
            href="/join-game"
            className="flex flex-col justify-between gap-7 md:gap-10 p-5 md:p-6 rounded-[20px] bg-bp-surface border border-bp-strong text-bp-text md:min-h-[150px] hover:border-bp-muted transition-colors"
          >
            <span className="flex justify-between items-center">
              <span className="font-mono text-[11px] md:text-xs tracking-[0.12em] uppercase text-bp-muted">{t("homeHaveTableId")}</span>
              <ArrowRight size={22} className="text-bp-accent" />
            </span>
            <span className={`font-display font-bold tracking-[-0.01em] ${tileTitleSize}`}>{t("homeJoinTable")}</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
