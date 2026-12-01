import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { pathnames } from "./src/i18n/routing";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * Trajna preusmerenja sa unutrašnjeg imena rute na lokalizovano.
 *
 * Do 30. avgusta 2026. nije postojala tabela `pathnames`, pa je svaki jezik
 * koristio srpska imena ruta: `/en/alati`, a ne `/en/tools`. Te adrese i danas
 * rade, ali ih next-intl preusmerava kodom **307 — privremeno**. Na 307 Google
 * zadržava staru adresu u indeksu kao glavnu i ne prenosi signale na novu, pa
 * ona zauvek stoji u izveštaju pod „Page with redirect". Kod 308 znači trajno:
 * stara adresa se gasi, a sve što je zaradila prelazi na novu.
 *
 * Ovde se preusmerava samo ono što je jednoznačno — adrese u kojima jezik već
 * stoji. Adresa bez prefiksa (`/usluge/rasveta`) namerno ostaje 307, jer njen
 * ishod zavisi od jezika posetioca (`localeDetection`), pa bi je trajno
 * preusmerenje zaključalo na srpski za sve, uključujući i one kojima treba
 * engleski.
 *
 * Spisak se izvodi iz same tabele putanja, pa ne može da se razmimoiđe sa njom
 * kad se sutra lokalizuje još neka ruta.
 */
function legacyLocaleRedirects() {
  const out: { source: string; destination: string; permanent: true }[] = [];
  const param = (p: string) => p.replace(/\[(\w+)\]/g, ":$1");

  for (const [unutrasnja, vrednost] of Object.entries(pathnames)) {
    if (typeof vrednost === "string") continue; // ista putanja na svim jezicima
    for (const [locale, lokalizovana] of Object.entries(vrednost)) {
      if (lokalizovana === unutrasnja) continue; // srpski najčešće
      out.push({
        source: `/${locale}${param(unutrasnja)}`,
        destination: `/${locale}${param(lokalizovana)}`,
        permanent: true,
      });
    }
  }
  return out;
}

const nextConfig: NextConfig = {
  async redirects() {
    return legacyLocaleRedirects();
  },
  experimental: {
    // Required: the app has two root layouts (public site and /uvid), so there
    // is no single layout Next.js can compose a 404 from.
    globalNotFound: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default withNextIntl(nextConfig);
