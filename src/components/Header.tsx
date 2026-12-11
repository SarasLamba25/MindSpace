import { Compass, LogOut } from "lucide-react";
import type { UserProfile } from "../types";

export default function Header({ profile, onSignOut }: { profile: UserProfile; onSignOut: () => void }) {
  return (
      <header className="border-b border-violet-900/10 bg-warm-bg/40 backdrop-blur-md sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          
          {/* Logo brand */}
          <div className="flex items-center gap-3">
            <div className="relative p-2.5 bg-violet-950/5 text-sage-green rounded-2xl border border-violet-900/10 flex items-center justify-center">
              <Compass className="w-5 h-5 text-sage-green/80" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-xl font-bold text-dark-charcoal tracking-tight">MindSpace</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-violet-100 border border-violet-900/10 rounded-full text-sage-green tracking-wider font-semibold">v3 Self-Compassion Hub</span>
              </div>
              <p className="text-xs text-dark-charcoal/60 font-sans tracking-wide">Your Grounded Daily Space for Reflection & Comfort</p>
            </div>
          </div>

          {/* User Signout or Status Area */}
          <div className="flex items-center gap-4">
            {profile.signedIn && (
              <div id="btn-user-avatar-badge" className="flex items-center gap-2 bg-violet-950/5 border border-violet-900/10 px-3.5 py-1.5 rounded-full">
                <span className="text-lg">{profile.avatar}</span>
                <span className="text-xs font-serif font-semibold text-dark-charcoal hidden sm:inline">{profile.name}</span>
              </div>
            )}

            {profile.signedIn && (
              <button
                id="btn-profile-signout"
                onClick={onSignOut}
                className="p-2 bg-violet-950/5 border border-violet-900/10 text-dark-charcoal/80 hover:text-red-600 hover:border-red-900/20 rounded-xl transition"
                title="Disconnect your identity"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      </header>
  );
}
