"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import dynamic from "next/dynamic"
import { useLocale } from "@/lib/locale-context"
import Logo from "@/components/Logo"

const SoundToggle = dynamic(() => import("@/components/SoundToggle"), { ssr: false })
const SettingsPanel = dynamic(() => import("@/components/SettingsPanel"), { ssr: false })
const UserMenu = dynamic(() => import("@/components/UserMenu"), { ssr: false })

export default function Navigation() {
  const { t } = useLocale()
  // On the game screen (tablet/desktop) the header center holds the game info chips
  const isGame = usePathname()?.startsWith("/game/")

  return (
    <nav className="fixed top-0 left-0 right-0 z-10 h-[var(--header-h)] bg-bp-bg/85 backdrop-blur-md border-b border-bp-border text-bp-text">
      <div className={`relative h-full ${isGame ? "max-w-[max(1440px,92vw)]" : "max-w-[1440px]"} mx-auto px-4 md:px-8 flex items-center justify-between gap-4`}>
        {/* Left: logo */}
        <Link href="/" aria-label={t("appName")} className="flex items-center gap-3 text-bp-text">
          <Logo size={40} />
          <span className={`${isGame ? "md:hidden xl:inline" : ""} font-display font-bold text-[17px] tracking-[-0.01em]`}>{t("appName")}</span>
        </Link>

        {/* Right */}
        <div className="flex items-center gap-1.5 md:gap-2">
          <SoundToggle />
          <SettingsPanel />
          <UserMenu />
        </div>
      </div>
    </nav>
  )
}
