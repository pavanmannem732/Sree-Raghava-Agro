import { Link } from "react-router-dom";
import { ArrowLeft, FileQuestion } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-sky-50 to-emerald-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-100 p-8 text-center">
        <img
          src="/sri-raghava-logo.png"
          alt="Sri Raghava Biotech"
          className="h-20 w-auto object-contain mx-auto mb-4"
        />
        <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#005A9C] flex items-center justify-center mx-auto mb-3">
          <FileQuestion className="w-6 h-6" />
        </div>
        <div className="text-3xl font-extrabold text-[#005A9C]">404</div>
        <h1 className="text-base font-bold text-slate-900 mt-1">Page Not Found</h1>
        <p className="text-xs text-slate-500 mt-2">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#005A9C] text-white text-xs font-semibold hover:bg-[#00487d] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
