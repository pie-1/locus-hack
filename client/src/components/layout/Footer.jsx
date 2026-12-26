import { Link } from "react-router-dom";

function StreetBand() {
  return (
    <svg viewBox="0 0 1440 72" className="block h-[72px] w-full bg-paper" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
      <g stroke="#0b2559" strokeWidth="1.8" fill="none" strokeLinejoin="round">
        <path d="M0 58 L660 40 H780 L1440 58" />
        <path d="M0 70 L676 44 M1440 70 L764 44" opacity=".45" />
        <path d="M0 22 H150 V58 H0 M150 30 L290 38 V54 L150 58" fill="#fff" />
        <path d="M1440 22 H1290 V58 H1440 M1290 30 L1150 38 V54 L1290 58" fill="#fff" />
        {[0,1,2,3,4].map(i => (
          <path key={i} d={`M${560 + i * 70} 68 L${688 + i * 14} 46 h16 L${788 + i * 38} 68 z`} opacity=".5" />
        ))}
      </g>
      <g fill="#0a7a43">
        <circle cx="110" cy="18" r="18" /><circle cx="1330" cy="18" r="18" />
        <circle cx="420" cy="44" r="8" /><circle cx="1020" cy="44" r="8" />
      </g>
      <g fill="#0f3d2e">
        <rect x="108" y="34" width="5" height="26" /><rect x="1328" y="34" width="5" height="26" />
      </g>
    </svg>
  );
}

const col = "text-sm text-sky-soft/75 transition-colors hover:text-white";

export default function Footer() {
  return (
    <footer>
      <StreetBand />
      <div className="bg-navy text-white">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-6 py-14 md:grid-cols-4 md:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <img src="/images/logo.png" alt="" className="h-8 w-8 object-contain brightness-0 invert" />
              <p className="font-serif text-2xl font-semibold text-white">Hello Police</p>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-sky-soft/70">
              Complaint drafting and routing software for Nepal Police. A hackathon prototype.
            </p>
            <p className="mt-5 inline-block rounded-full bg-white/10 px-3 py-1 text-xs text-sky-soft/80">
              Prototype · Synthetic data only
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-gold">For citizens</p>
            <ul className="mt-4 space-y-3">
              <li><Link className={col} to="/citizen">Find the right department</Link></li>
              <li><Link className={col} to="/public-response">Response times</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-gold">For officers</p>
            <ul className="mt-4 space-y-3">
              <li><Link className={col} to="/login">Officer login</Link></li>
              <li><Link className={col} to="/control">Control room</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-gold">Emergency</p>
            <p className="mt-4 text-3xl font-bold text-gold">100</p>
            <p className="mt-2 text-sm text-sky-soft/70">
              In danger now? Call the police line. Do not wait for this app. For online fraud, call 1247.
            </p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-[1240px] px-6 py-5 text-xs text-sky-soft/55 md:px-8">
            General information only, not legal advice. Every report and every routing decision is confirmed by an officer.
          </p>
        </div>
      </div>
    </footer>
  );
}