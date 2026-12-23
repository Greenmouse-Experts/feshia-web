import { Link } from "@tanstack/react-router";
import { ChevronDown, Instagram, Mail } from "lucide-react";
import {
  DISPLAY_COUNTRY_OPTIONS,
  getCountryFlag,
  useDisplayCurrency,
} from "@/store/currencyStore";

const FESHIA_LOGO = "/logo.png";

const INSTAGRAM_URL =
  "https://www.instagram.com/reel/DgtMNprpqd-/?lqvp=dWQ5MGVrYzdiNHZz";

export function PublicFooter() {
  const {
    countryName,
    countryCode,
    currency,
    source,
    setManualCountry,
    resetToAuto,
  } = useDisplayCurrency();

  const isListedCountry = DISPLAY_COUNTRY_OPTIONS.some(
    (opt) => opt.countryCode === countryCode,
  );
  const selectValue = source === "manual" ? countryCode : "__auto__";

  const handleCountryChange = (value: string) => {
    if (value === "__auto__") {
      void resetToAuto();
      return;
    }
    const chosen = DISPLAY_COUNTRY_OPTIONS.find(
      (opt) => opt.countryCode === value,
    );
    if (chosen) {
      setManualCountry(chosen);
    }
  };

  return (
    <footer className="border-t border-white/10 bg-[#111115] text-white">
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pb-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5 lg:gap-8">
          {/* Brand & Offices */}
          <div className="space-y-5 lg:col-span-2">
            <Link to="/" aria-label="FESHIA Home" className="inline-block">
              <img
                src={FESHIA_LOGO}
                alt="FESHIA"
                className="h-10 w-auto"
                draggable={false}
              />
            </Link>
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Global Offices
              </p>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-xs text-zinc-300 sm:grid-cols-2">
                {[
                  "ukoffice@feshia.com",
                  "canadaoffice@feshia.com",
                  "europeoffice@feshia.com",
                  "usaoffice@feshia.com",
                  "asiaoffice@feshia.com",
                  "africaoffice@feshia.com",
                  "australiaoffice@feshia.com",
                ].map((email) => (
                  <li key={email}>
                    <a
                      href={`mailto:${email}`}
                      className="inline-flex items-center gap-2 transition-colors hover:text-[#ED268F]"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#ED268F]" />
                      <span>{email}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="FESHIA on Instagram"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#ED268F]/50 hover:text-[#ED268F]"
              >
                <Instagram className="h-3.5 w-3.5" />
                Instagram
              </a>
              <label className="relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111115] shadow-sm transition-colors hover:bg-zinc-100">
                <span aria-hidden="true">{getCountryFlag(countryCode)}</span>
                <span>
                  {countryName} · {currency}
                </span>
                <ChevronDown className="h-3 w-3 opacity-70" />
                <select
                  aria-label="Select display currency"
                  value={selectValue}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                >
                  <option
                    value="__auto__"
                    className="bg-[#111115] text-zinc-200"
                  >
                    Auto (IP)
                    {source !== "manual"
                      ? ` — ${countryName} (${currency})`
                      : ""}
                  </option>
                  {!isListedCountry && source === "manual" && (
                    <option
                      value={countryCode}
                      className="bg-[#111115] text-zinc-200"
                    >
                      {getCountryFlag(countryCode)} {countryName} · {currency}
                    </option>
                  )}
                  {DISPLAY_COUNTRY_OPTIONS.map((opt) => (
                    <option
                      key={opt.countryCode}
                      value={opt.countryCode}
                      className="bg-[#111115] text-zinc-200"
                    >
                      {getCountryFlag(opt.countryCode)} {opt.countryName} ·{" "}
                      {opt.currency}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div>
            <h4 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-white">
              Discover
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link
                  to="/universities"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  Institution Directory
                </Link>
              </li>
              <li>
                <Link
                  to="/destinations"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  Study Destinations
                </Link>
              </li>
              <li>
                <Link
                  to="/ai-search"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  AI Deep Search
                </Link>
              </li>
              <li>
                <Link
                  to="/talk-to-consultant"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  Talk to a Consultant
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-white">
              Resources
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link
                  to="/blogs"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  Blogs & Student Stories
                </Link>
              </li>
              <li>
                <Link
                  to="/events"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  Events & Webinars
                </Link>
              </li>
              <li>
                <Link
                  to="/faqs"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  FAQs
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-and-conditions"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-white">
              Portals
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link
                  to="/auth/login"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  Student & Admin Login
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="hover:text-[#ED268F] transition-colors"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white sm:flex-row sm:items-center sm:justify-between sm:pr-44">
          <p className="font-medium text-white">
            © Copyright 2026 Feshia. All rights reserved.
          </p>
          <p className="font-medium text-white">
            Powered by EDUFACT CONSULTANTS
          </p>
        </div>
      </div>
    </footer>
  );
}
