import { useEffect, useState } from "react";
import { RefreshCw, ServerCrash } from "lucide-react";
import { checkBackendHealth } from "../api/client";

interface ServiceUnavailablePageProps {
  onRecovered: () => void;
}

export function ServiceUnavailablePage({ onRecovered }: ServiceUnavailablePageProps) {
  const [checking, setChecking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15);

  const retryNow = async () => {
    setChecking(true);
    const ok = await checkBackendHealth();
    setChecking(false);
    if (ok) {
      onRecovered();
    } else {
      setSecondsLeft(15);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          retryNow();
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-sky-50 to-emerald-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-100 p-8 text-center">
        <img
          src="/sri-raghava-logo.png"
          alt="Sri Raghava Biotech"
          className="h-20 w-auto object-contain mx-auto mb-4"
        />
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
          <ServerCrash className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold text-[#005A9C]">
          We&apos;re Restoring Our Services
        </h1>
        <p className="text-xs text-slate-600 mt-2 leading-relaxed">
          We are temporarily unable to reach the Sri Raghava Biotech server. Your data is safe—please
          wait a moment while we reconnect.
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={checking}
            onClick={retryNow}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#005A9C] text-white text-xs font-semibold hover:bg-[#00487d] transition disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Checking connection..." : "Retry Now"}
          </button>
          <p className="text-[11px] text-slate-400">
            Automatically retrying in {secondsLeft}s...
          </p>
        </div>
      </div>
    </div>
  );
}
