"use client";

import { Sparkles } from "lucide-react";

interface WelcomeOrbProps {
  theme: "blue" | "violet" | "emerald" | "amber";
}

const THEME_ACCENT_GRADIENTS = {
  blue: "from-blue-500 to-indigo-600",
  violet: "from-purple-500 to-rose-500",
  emerald: "from-emerald-400 to-teal-600",
  amber: "from-amber-400 to-orange-600",
};

export default function WelcomeOrb({ theme }: WelcomeOrbProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-8 relative">
      {/* 3D-like glowing holographic fluid Aura Orb */}
      <div className="relative w-44 h-44 mb-8 flex items-center justify-center select-none group cursor-pointer">
        {/* Glowing blur under-ring */}
        <div className={`absolute inset-0 rounded-full bg-gradient-to-tr ${THEME_ACCENT_GRADIENTS[theme]} opacity-30 blur-2xl animate-pulse duration-1000 scale-105`} />
        
        {/* Morphing liquid core */}
        <div 
          className={`absolute inset-2 rounded-[40%_60%_70%_30%_/_40%_50%_60%_50%] bg-gradient-to-tr ${THEME_ACCENT_GRADIENTS[theme]} opacity-70 animate-[spin_12s_infinite_linear] border border-white/10 shadow-2xl transition-all duration-500 group-hover:scale-105`}
        >
          {/* Inner highlight sphere */}
          <div className="absolute inset-4 rounded-full bg-gradient-to-b from-white/20 to-transparent blur-[3px]" />
        </div>
        <Sparkles className="w-10 h-10 text-white relative z-10 group-hover:rotate-12 transition-transform duration-500" />
      </div>

      <h3 className="text-base font-bold text-slate-200 tracking-tight">Your Conversations</h3>
      <p className="text-xs text-slate-400 mt-2 max-w-xs text-center leading-relaxed font-normal">
        Select a conversation from the sidebar to begin, or search for users to send a connection request.
      </p>
    </div>
  );
}
