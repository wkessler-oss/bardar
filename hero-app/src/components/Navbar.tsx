import { ChevronDown, Martini } from "lucide-react";

export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 z-50 flex w-full items-center justify-between bg-transparent px-6 py-4">
      {/* Left: brand */}
      <a href="#" className="flex items-center gap-2 text-ink">
        <Martini className="h-6 w-6 text-brand" strokeWidth={2.25} />
        <span className="font-sans text-lg font-semibold tracking-tight">bardar</span>
      </a>

      {/* Center: links (hidden on mobile) */}
      <div className="hidden items-center gap-8 font-sans text-sm font-medium md:flex">
        <button className="flex items-center gap-1 text-ink/70 transition-colors hover:text-ink">
          How it works <ChevronDown className="h-4 w-4" />
        </button>
        <a href="#" className="text-ink/70 transition-colors hover:text-ink">
          Features
        </a>
        <a href="#" className="text-ink/70 transition-colors hover:text-ink">
          Pricing
        </a>
        <a href="#" className="text-ink/70 transition-colors hover:text-ink">
          FAQ
        </a>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-4">
        <a
          href="#"
          className="hidden font-sans text-sm font-medium text-ink/70 transition-colors hover:text-ink sm:block"
        >
          Book a demo
        </a>
        <a
          href="#"
          className="rounded-full bg-ink px-5 py-2.5 font-sans text-sm font-semibold text-white transition-colors hover:bg-[#132f1f]"
        >
          Get notified
        </a>
      </div>
    </nav>
  );
}
