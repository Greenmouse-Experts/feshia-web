import { Link } from '@tanstack/react-router'
import { GraduationCap } from 'lucide-react'

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-primary text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold">
              <GraduationCap className="h-5 w-5 text-teal-400" />
              <span>FESHIA</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              International study abroad discovery, AI-assisted university research, and dedicated admission advisory by Edufacts Consulting.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-white">Explore</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/universities" className="hover:text-white">University Directory</Link></li>
              <li><Link to="/destinations" className="hover:text-white">Study Destinations</Link></li>
              <li><Link to="/ai-search" className="hover:text-white">AI Deep Search</Link></li>
              <li><Link to="/talk-to-consultant" className="hover:text-white">Talk to a Consultant</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-white">Resources</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/blogs" className="hover:text-white">Blogs & Student Stories</Link></li>
              <li><Link to="/events" className="hover:text-white">Events & Webinars</Link></li>
              <li><Link to="/faqs" className="hover:text-white">FAQs</Link></li>
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-white">Portals</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/auth/login" className="hover:text-white">Student & Staff Sign In</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Edufacts Consulting</Link></li>
            </ul>
            <p className="mt-4 text-xs text-slate-400">
              Data provenance retained from Hipo, Univs, DEQAR & Edlink.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-700/70 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} FESHIA — Edufacts Consulting. Built by Greenmouse Technologies.</p>
          <p>NDPA & Data Protection Compliant • AI Guidance Non-Guaranteed</p>
        </div>
      </div>
    </footer>
  )
}
