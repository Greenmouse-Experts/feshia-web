import { Link } from "@tanstack/react-router";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";

const FESHIA_LOGO = "/logo.png";

const INSTAGRAM_URL =
  "https://www.instagram.com/reel/DgtMNprpqd-/?lqvp=dWQ5MGVrYzdiNHZz";

export function PublicFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#111115] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand & Offices */}
          <div className="space-y-4 lg:col-span-2">
            <img
              src={FESHIA_LOGO}
              alt="FESHIA"
              className="h-10 w-auto brightness-0 invert"
              draggable={false}
            />
            <p className="max-w-sm text-sm text-zinc-400 leading-relaxed">
              International study abroad discovery, AI-assisted university
              research, and dedicated admission advisory by FESHIA.
            </p>
            <ul className="space-y-2.5 text-xs text-zinc-300 pt-1">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#ED268F]" />
                <span>
                  7 Ikorodu Road, Maryland, Lagos — Nigeria • Box 221, Flinders
                  Lane, VIC 8009 Australia
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-[#ED268F]" />
                <span>+234 901 994 7067 • +61 412 581 295</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-[#ED268F]" />
                <span>admissions@feshia.com</span>
              </li>
            </ul>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="FESHIA on Instagram"
              className="inline-flex items-center gap-2.5 text-sm text-zinc-300 transition-colors hover:text-[#ED268F]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5">
                <Instagram className="h-4 w-4" />
              </span>
              Instagram
            </a>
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
                  University Directory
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
                  Student & Admin Sign In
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
            <p className="mt-5 text-[11px] text-zinc-500 leading-relaxed">
              University records cached with provenance from Hipo, Univs, DEQAR
              & Edlink.
            </p>
            <p className="mt-2 text-[10px] text-zinc-500">
              Powered by EDUFACT CONSULTANTS
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
