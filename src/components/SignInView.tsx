import { FormEvent } from "react";
import { motion } from "motion/react";
import { Heart } from "lucide-react";
import type { UserProfile } from "../types";
import { COMPANION_ARCHETYPES, COMPANION_AVATARS, AVAILABLE_INTERESTS } from "../constants";

interface Props {
  profile: UserProfile;
  onProfileChange: (p: UserProfile) => void;
  companionName: string;
  onCompanionChange: (name: string, avatar: string) => void;
  periodCareOn: boolean;
  onPeriodCareChange: (on: boolean) => void;
  onSubmit: () => void;
}

export default function SignInView({ profile, onProfileChange, companionName, onCompanionChange, periodCareOn, onPeriodCareChange, onSubmit }: Props) {
  const handleSignIn = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const handleToggleInterest = (interest: string) => {
    const interests = profile.interests.includes(interest)
      ? profile.interests.filter((i) => i !== interest)
      : [...profile.interests, interest];
    onProfileChange({ ...profile, interests });
  };

  return (
          <motion.main 
            key="signin-portal"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex items-center justify-center px-4 py-16 z-10"
          >
            <div id="signin-card" className="w-full max-w-xl p-8 rounded-3xl wellness-glass border-violet-500/10 shadow-xl relative">
              <div className="absolute top-0 right-0 w-48 h-48 bg-sage-green/5 rounded-full blur-3xl pointer-events-none" />

              <div className="text-center mb-8">
                <div className="inline-block p-4 bg-violet-950/5 border border-violet-900/10 rounded-full mb-3 text-3xl">
                  🏡
                </div>
                <h2 className="font-serif text-2xl font-bold text-dark-charcoal">Begin Your Daily Caring Space</h2>
                <p className="text-xs text-dark-charcoal/70 mt-1.5 max-w-md mx-auto leading-relaxed">
                  MindSpace is your personal, private, non-clinical portal. Customize your supportive companion voice and sign in to access emotional metrics, menstrual health tools, and interest-based routines.
                </p>
              </div>

              <form onSubmit={handleSignIn} className="space-y-6">
                
                {/* Traveler profile detail input */}
                <div>
                  <label className="block text-xs font-mono text-sage-green uppercase tracking-widest mb-2 font-bold">Your Name</label>
                  <div className="flex gap-2">
                    <select
                      value={profile.avatar}
                      onChange={(e) => onProfileChange({ ...profile, avatar: e.target.value })}
                      className="p-3 bg-violet-950/5 border border-violet-900/10 rounded-xl text-dark-charcoal outline-none text-xl"
                    >
                      {COMPANION_AVATARS.map((av) => (
                        <option key={av} value={av}>{av}</option>
                      ))}
                    </select>
                    <input
                      required
                      type="text"
                      id="inp-signin-username"
                      value={profile.name}
                      onChange={(e) => onProfileChange({ ...profile, name: e.target.value })}
                      placeholder="Enter your name..."
                      className="w-full p-3 bg-violet-950/5 border border-violet-900/10 rounded-xl text-dark-charcoal outline-none text-sm placeholder:text-dark-charcoal/35 focus:border-sage-green/45"
                    />
                  </div>
                </div>

                {/* Companion Archetype Customizer */}
                <div>
                  <label className="block text-xs font-mono text-sage-green uppercase tracking-widest mb-3 font-bold">Choose Your Companion Voice</label>
                  <div className="grid grid-cols-1 gap-3">
                    {COMPANION_ARCHETYPES.map((arch) => (
                      <button
                        key={arch.name}
                        type="button"
                        id={`arch-${arch.name.replace(/\s+/g, '-').toLowerCase()}`}
                        onClick={() => onCompanionChange(arch.name, arch.icon)}
                        className={`p-4 rounded-2xl border text-left flex gap-3 transition-all ${
                          companionName === arch.name
                            ? "bg-violet-900/5 border-sage-green/60 shadow-md"
                            : "bg-violet-950/5 border-violet-900/10 hover:border-violet-700/30"
                        }`}
                      >
                        <span className="text-2xl pt-1">{arch.icon}</span>
                        <div>
                          <span className="font-serif text-sm font-semibold text-dark-charcoal block">{arch.name}</span>
                          <span className="text-xs text-dark-charcoal/70 leading-relaxed font-sans">{arch.desc}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Default Interests Checklist */}
                <div>
                  <label className="block text-xs font-mono text-sage-green uppercase tracking-widest mb-2 font-bold">Your Stress-Relieving Interests</label>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_INTERESTS.map((interest) => {
                      const isSel = profile.interests.includes(interest);
                      return (
                        <button
                          key={interest}
                          type="button"
                          id={`interest-check-${interest.toLowerCase().replace(/\s+/g, '')}`}
                          onClick={() => handleToggleInterest(interest)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                            isSel 
                              ? "bg-violet-900/10 border-sage-green text-sage-green" 
                              : "bg-violet-950/5 border-violet-900/15 text-dark-charcoal/60 hover:border-violet-700"
                          }`}
                        >
                          {interest}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional features */}
                <div>
                  <label className="block text-xs font-mono text-sage-green uppercase tracking-widest mb-2 font-bold">Optional Features</label>
                  <label
                    htmlFor="chk-period-care-option"
                    className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition ${periodCareOn ? "bg-rose-500/10 border-rose-400/60" : "bg-violet-950/5 border-violet-900/15 hover:border-violet-700"}`}
                  >
                    <input
                      id="chk-period-care-option"
                      type="checkbox"
                      checked={periodCareOn}
                      onChange={(e) => onPeriodCareChange(e.target.checked)}
                      className="mt-1 accent-rose-500"
                    />
                    <span className="text-xs leading-relaxed">
                      <b className="text-sm font-serif">🩸 Period Care</b>
                      <br />
                      <span className="text-dark-charcoal/60">A private period tracker with predictions and care tips that learn your own cycle. Entirely optional, and you can add or hide it any time.</span>
                    </span>
                  </label>
                </div>

                {/* Submit to alignment login */}
                <button
                  type="submit"
                  id="btn-signin-submit"
                  className="w-full py-3.5 bg-sage-green text-white text-sm font-bold rounded-xl transition hover:opacity-90 flex items-center justify-center gap-2 outline-none cursor-pointer shadow-sm"
                >
                  <Heart className="w-4 h-4 text-white fill-white/10" />
                  <span>Enter MindSpace Companion</span>
                </button>
              </form>
            </div>
          </motion.main>
  );
}
