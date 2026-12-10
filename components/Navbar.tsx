"use client"

import { useState, useEffect } from "react"
import { Link, usePathname } from "@/i18n/navigation"
import NextLink from "next/link"
import BrandLogo from "@/components/BrandLogo"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import SiteSearch from "@/components/SiteSearch"
import { useSession } from "next-auth/react"
import { useLocale, useTranslations } from "next-intl"
import SiteLink from "@/components/SiteLink"
import { useSiteMenu } from "@/lib/use-site-menu"
import { isExternalHref, linkLabel } from "@/lib/site-menu"
import { isPanelRole } from "@/lib/permissions"
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion"

// /aula y /superadmin viven fuera de app/(site)/[locale] — nunca deben
// llevar prefijo de idioma, por eso usan next/link (no el Link de next-intl).

export default function Navbar() {
  const t = useTranslations("Navbar")
  const locale = useLocale()
  const menu = useSiteMenu(locale)
  const { data: session, status } = useSession()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen]         = useState(false)
  const [hovered, setHovered]   = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const pathname                = usePathname()

  // Los enlaces vienen del panel (Portada y contacto → Menú y pie de página); sin configuración son los de siempre.
  const NAV_LINKS = menu.header
    .filter((l) => l.visible)
    .map((l) => ({ id: l.id, href: l.href, label: linkLabel(l, locale, (k) => t(k as "inicio")), external: isExternalHref(l.href) }))

  const { scrollYProgress, scrollY } = useScroll()
  const barScaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 })

  const [showTop, setShowTop] = useState(false)
  useEffect(() => {
    const unsub = scrollY.on("change", (v) => setShowTop(v > 400))
    return unsub
  }, [scrollY])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => { document.body.style.overflow = "" }
  }, [open])

  // Atajos: Ctrl/⌘+K abre el buscador; Esc cierra el menú móvil
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen((v) => !v) }
      else if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const isLoggedIn = status === "authenticated" && !!session
  const isAdmin    = isPanelRole(session?.user?.role)
  // Estas dos rutas abren sobre fondos oscuros. El menú conserva contraste
  // alto hasta que el usuario comienza a desplazarse por la página.
  const isDarkHero = pathname === "/" || pathname === "/conoce-a-devora"

  return (
    <>
      {/* Barra de progreso de scroll */}
      <motion.div
        aria-hidden
        style={{
          position: "fixed", top: 0, left: 0, right: 0,
          height: 2,
          background: "linear-gradient(90deg,#A76D61,#C49F72,#E0CCB1)",
          transformOrigin: "0%",
          scaleX: barScaleX,
          zIndex: 200,
        }}
      />

      {/* Botón volver al inicio */}
      <AnimatePresence>
        {showTop && (
          <motion.button
            key="back-to-top"
            initial={{ opacity: 0, scale: 0.8, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 16 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label={t("volverInicio")}
            className="back-to-top"
            style={{
              zIndex: 90,
              width: 44, height: 44, borderRadius: "50%",
              background: "var(--grad-cta)",
              border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 8px 28px rgba(167,109,97,.42)",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7"/>
            </svg>
          </motion.button>
        )}
      </AnimatePresence>

      <nav className={`jnav${scrolled ? " scrolled" : ""}${isDarkHero ? " over-hero" : ""}`} id="nav" aria-label="Navegación principal">
        <Link href="/" aria-label={t("verSitio")}>
          <BrandLogo height={80} variant="square" priority />
        </Link>

        <div className="nav-links">
          {NAV_LINKS.map((l) => {
            const isActive = !l.external && (pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href)))
            const showLine = hovered === l.href || (!hovered && isActive)
            return (
              <div key={l.id} style={{ position: "relative", display: "inline-flex" }}
                onMouseEnter={() => setHovered(l.href)}
                onMouseLeave={() => setHovered(null)}
              >
                <SiteLink href={l.href} className={isActive ? "active" : undefined} aria-current={isActive ? "page" : undefined}>
                  {l.label}
                </SiteLink>
                {showLine && (
                  <motion.div
                    layoutId="nav-underline"
                    style={{
                      position: "absolute", bottom: -4, left: 0, right: 0,
                      height: 1, background: "var(--gold)", borderRadius: 1,
                    }}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </div>
            )
          })}
        </div>

        <div className="nav-actions">
          {/* Buscar */}
          <button className="nav-search" aria-label={`${t("buscar")} (Ctrl+K)`} aria-haspopup="dialog" onClick={() => setSearchOpen(true)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="11" cy="11" r="7"/>
              <path d="M21 21l-4.35-4.35"/>
            </svg>
          </button>

          <LanguageSwitcher />

          {status === "loading" ? (
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(165,141,102,.15)", animation: "pulse 1.5s ease-in-out infinite" }} />
          ) : isLoggedIn ? (
            <NextLink href={isAdmin ? "/superadmin" : "/aula"} className="nav-account">
              {isAdmin ? t("panelAdmin") : t("miAula")} →
            </NextLink>
          ) : (
            <>
              <Link href="/login" className="nav-login">
                {t("iniciarSesion")}
              </Link>
              <Link href="/#programas" className="btn solid" style={{ padding: "9px 18px", fontSize: 11 }}>
                {t("uneteAhora")}
              </Link>
            </>
          )}
        </div>

        {/* Hamburger mobile — se oculta cuando el overlay está abierto */}
        <button onClick={() => setOpen(!open)} aria-label={open ? t("cerrarMenu") : t("abrirMenu")} aria-expanded={open} aria-controls="mobile-menu" className="nav-toggle"
          style={{ display: open ? "none" : undefined }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ display: "block", width: 24, height: 1.5, background: "var(--aqua)", transition: ".3s" }} />
          ))}
        </button>
      </nav>

      {/* Mobile overlay con AnimatePresence */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-menu"
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label={t("abrirMenu")}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: "fixed", inset: 0, zIndex: 55,
              background: "linear-gradient(150deg, rgba(92,34,24,.97) 0%, rgba(74,24,16,.97) 100%)",
              backdropFilter: "blur(20px)",
              display: "flex", flexDirection: "column",
              justifyContent: "center", padding: "0 32px",
            }}
          >
            <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {NAV_LINKS.map((l, i) => (
                <motion.div
                  key={l.id}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.06 + i * 0.06 }}
                >
                  <SiteLink href={l.href} onClick={() => setOpen(false)} style={{
                    fontFamily: "var(--serif)", fontSize: 32, color: "#F6F1E7",
                    textDecoration: "none", padding: "10px 0", display: "block",
                    borderBottom: "1px solid rgba(196,159,114,.18)",
                    transition: "color .2s",
                  }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#C49F72")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#F6F1E7")}
                  >
                    {l.label}
                  </SiteLink>
                </motion.div>
              ))}
            </nav>

            <motion.button
              type="button"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.26 }}
              onClick={() => { setOpen(false); setSearchOpen(true) }}
              style={{
                marginTop: 22, display: "flex", alignItems: "center", gap: 10, width: "100%",
                padding: "13px 16px", borderRadius: 10, cursor: "pointer", fontSize: 14,
                background: "rgba(246,241,231,.08)", color: "rgba(246,241,231,.85)",
                border: "1px solid rgba(196,159,114,.3)", fontFamily: "inherit",
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>
              </svg>
              {t("buscarPlaceholder")}
            </motion.button>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              style={{ marginTop: 28, display: "flex", justifyContent: "center" }}
            >
              <LanguageSwitcher variant="light" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.36 }}
              style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}
            >
              {isLoggedIn ? (
                <NextLink href={isAdmin ? "/superadmin" : "/aula"} onClick={() => setOpen(false)}
                  className="btn solid" style={{ textAlign: "center" }}>
                  {isAdmin ? t("panelAdmin") : t("miAula")} →
                </NextLink>
              ) : (
                <>
                  <Link href="/login" onClick={() => setOpen(false)} style={{
                    color: "rgba(246,241,231,.85)", fontSize: 13, letterSpacing: ".2em",
                    textTransform: "uppercase", textDecoration: "none", padding: "12px 0", textAlign: "center",
                  }}>
                    {t("iniciarSesion")}
                  </Link>
                  <Link href="/#programas" onClick={() => setOpen(false)} className="btn solid" style={{ textAlign: "center" }}>
                    {t("uneteAhora")}
                  </Link>
                </>
              )}
            </motion.div>

            <button onClick={() => setOpen(false)} aria-label={t("cerrarMenu")} style={{
              position: "absolute", top: 16, right: 16,
              background: "none", border: "none", color: "#F6F1E7", fontSize: 32, cursor: "pointer",
              lineHeight: 1, width: 48, height: 48, display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <SiteSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
