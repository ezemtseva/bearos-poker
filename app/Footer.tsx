"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useLocale } from "@/lib/locale-context"

export default function Footer() {
  const { t } = useLocale()
  const pathname = usePathname()
  const isGame = pathname?.startsWith("/game/")
  const isHome = pathname === "/"

  return (
    <footer
      className={`${isGame ? "hidden md:block" : ""} ${isHome ? "" : "border-t border-bp-border"}`}
    >
      {/* In a game on big monitors the footer is slim and always on screen: GameTable.tsx reserves its height (41px) */}
      <div className={`max-w-[1280px] mx-auto px-4 py-5 md:px-8 md:py-7 ${isGame ? "min-[1900px]:py-3 min-[1900px]:max-w-[92vw]" : ""} flex justify-between gap-3 flex-wrap font-mono text-[11px] md:text-xs tracking-[0.08em] uppercase text-bp-dim`}>
        {/* In a game the rules open in a new tab so that the player stays at the table */}
        <Link href="/how-to-play" target={isGame ? "_blank" : undefined} className="text-bp-muted hover:text-bp-accent transition-colors">
          {t("footerRules")}
        </Link>
        <a href="https://sundaybrosclub.com" target="_blank" rel="noopener noreferrer" className="text-bp-muted hover:text-bp-accent transition-colors">
          <span className="hidden md:inline">{t("footerPartOfClub")}</span>
          <span className="md:hidden">{t("footerClub")}</span>
        </a>
      </div>
    </footer>
  )
}
