import { Phone, ShieldAlert, Heart, Copy, Check, Info } from "lucide-react";
import { useState } from "react";

export default function SafetyProtocols() {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const helplines = [
    {
      name: "iCall (India)",
      number: "9152987821",
      descr: "Free psychosocial helpline run by the Tata Institute of Social Sciences. Compassionate professional counselors ready to assist you safely, warmly, and completely.",
      hours: "Mon-Sat, 8am-10pm IST"
    },
    {
      name: "Vandrevala Foundation",
      number: "18602662345",
      formatted: "1860-2662-345",
      descr: "24/7 free multilingual professional counselor network offering active listening, care guidance, and immediate emotional de-escalation support.",
      hours: "24 Hours / 7 Days"
    },
    {
      name: "AASRA (Crisis support)",
      number: "919820466726",
      formatted: "91-9820466726",
      descr: "A dedicated 24-hour non-judgmental suicide prevention counsel helpline always open to anchor you during heavy downswings.",
      hours: "24 Hours / 7 Days"
    },
    {
      name: "Tele MANAS (Govt of India)",
      number: "14416",
      descr: "National mental health initiative of India offering professional counselors for accessible tele-consultation and general psychological healing.",
      hours: "24 Hours / 7 Days"
    }
  ];

  const handleCopy = (num: string, name: string) => {
    navigator.clipboard.writeText(num);
    setCopiedText(name);
    setTimeout(() => setCopiedText(null), 2500);
  };

  return (
    <div className="p-6 rounded-3xl wellness-glass border-violet-500/15">
      <div className="flex items-center gap-2.5 mb-4 text-violet-300">
        <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0" />
        <h3 className="font-serif text-lg font-medium text-dark-charcoal">Compassionate Physical Anchors</h3>
      </div>

      <p className="text-sm text-dark-charcoal/80 leading-relaxed max-w-2xl mb-6 font-sans">
        When feelings get hard or you find yourself under heavy stress, please remember that reaching out to someone is a powerful form of self-care. You don't have to carry emotional burdens in isolation. These free, caring resources are staffed by supportive professionals ready to listen and assist you.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {helplines.map((line) => (
          <div key={line.name} className="p-4 rounded-2xl bg-violet-955/20 border border-violet-900/40 flex flex-col justify-between hover:border-violet-500/40 transition-all duration-300">
            <div>
              <div className="flex justify-between items-start gap-2 mb-2">
                <span className="font-serif text-base font-semibold text-dark-charcoal">{line.name}</span>
                <span className="text-[9px] font-mono font-semibold uppercase text-cyan-400 bg-cyan-950/40 border border-cyan-800/25 px-2 py-0.5 rounded-full shrink-0 tracking-wider">
                  {line.hours}
                </span>
              </div>
              <p className="text-xs text-dark-charcoal/70 leading-relaxed mb-4">{line.descr}</p>
            </div>

            <div className="flex items-center gap-2 bg-violet-955/40 border border-violet-900/40 p-2.5 rounded-xl justify-between">
              <a 
                href={`tel:${line.number}`} 
                id={`call-${line.name.replace(/\s+/g, '-').toLowerCase()}`}
                className="flex items-center gap-2 font-mono text-xs font-semibold text-amber-400 hover:text-amber-300 transition"
              >
                <Phone className="w-4 h-4 text-amber-400 fill-amber-400/20" />
                <span>{line.formatted || line.number}</span>
              </a>

              <button
                id={`copy-${line.name.replace(/\s+/g, '-').toLowerCase()}`}
                onClick={() => handleCopy(line.number, line.name)}
                className="p-1.5 bg-violet-900/45 border border-violet-800/40 text-dark-charcoal/70 hover:text-dark-charcoal hover:border-violet-600 rounded-lg transition"
                title="Copy helpline number"
              >
                {copiedText === line.name ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-3 bg-violet-950/10 border border-violet-900/30 p-4 rounded-2xl">
        <Heart className="w-5 h-5 text-amber-500 fill-amber-500/10 shrink-0" />
        <p className="text-xs text-dark-charcoal/70 leading-relaxed font-sans">
          <strong>Never feel that your query is minor.</strong> You are not alone in this heavy night. Help is always available. Speak with a loved one or connect immediately with any counselor listed above. We are cheering for your peace.
        </p>
      </div>
    </div>
  );
}
