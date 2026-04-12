'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';

type SGRequest = {
  id: string;
  requested_category: string;
  product_type?: string;
  status: string;
  is_anonymous: boolean;
  is_from_circle_member: boolean;
  created_at: string;
  sender?: {
    display_name: string;
    avatar_url?: string;
  } | null;
};

const CATEGORY_LABELS: { [key: string]: string } = {
  tops: 'rozmiar odzieży górnej',
  bottoms: 'rozmiar odzieży dolnej',
  footwear: 'rozmiar obuwia',
  headwear: 'rozmiar nakryć głowy',
  accessories: 'rozmiar akcesoriów',
  outerwear: 'rozmiar odzieży wierzchniej',
  kids: 'rozmiar dziecięcy',
};

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'SecretGiver';

export default function PublicSecretGiverPage() {
  const params = useParams();
  const token = params?.token as string;

  const [request, setRequest] = useState<SGRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [responding, setResponding] = useState(false);
  const [sizeValue, setSizeValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submittedAction, setSubmittedAction] = useState<'approve' | 'reject'>('approve');

  useEffect(() => {
    if (!token) return;

    fetch(`/api/v1/secret-giver/public/${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setRequest(data.request);
        }
      })
      .catch(() => {
        setError('Nie udało się pobrać prośby');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleRespond = async (action: 'approve' | 'reject') => {
    if (action === 'approve' && !sizeValue.trim()) return;

    setResponding(true);

    try {
      const res = await fetch(`/api/v1/secret-giver/public/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          data_payload: action === 'approve' ? sizeValue.trim() : undefined,
        }),
      });

      if (res.ok) {
        setSubmittedAction(action);
        setSubmitted(true);
      }
    } catch {
      // silently handle
    } finally {
      setResponding(false);
    }
  };

  // ── Loading ──────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#061423]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#9B7EC8] border-t-transparent mx-auto mb-6" />
          <p className="text-[#8fa9c5] text-sm tracking-wide">Ładowanie...</p>
        </div>
      </div>
    );
  }

  // ── Error / Not Found ────────────────────────────────────────────

  if (error || !request) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#061423] p-4">
        <div className="bg-[#0B1E33] rounded-2xl p-10 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-[#112840] flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-[#CF6679]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-2xl font-light text-[#E8E2F0] mb-3" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
            Prośba niedostępna
          </h1>
          <p className="text-[#9B95A8] text-sm mb-8 leading-relaxed">
            {error || 'Ta prośba nie istnieje lub została już rozpatrzona.'}
          </p>
          <Link
            href="/"
            className="inline-block px-8 py-3 bg-[#9B7EC8] text-white text-sm font-medium rounded-[14px] hover:bg-[#7A5BA8] transition-colors"
          >
            Strona główna
          </Link>
        </div>
      </div>
    );
  }

  // ── Submitted ────────────────────────────────────────────────────

  if (submitted) {
    const isApproved = submittedAction === 'approve';

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#061423] p-4">
        <div className="bg-[#0B1E33] rounded-2xl p-10 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-[#112840] flex items-center justify-center mx-auto mb-6">
            {isApproved ? (
              <svg className="w-8 h-8 text-[#9B7EC8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-8 h-8 text-[#9B95A8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
          </div>
          <h1 className="text-2xl font-light text-[#E8E2F0] mb-3" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
            {isApproved ? 'Dziękujemy' : 'Prośba odrzucona'}
          </h1>
          <p className="text-[#9B95A8] text-sm mb-8 leading-relaxed">
            {isApproved
              ? 'Twój rozmiar został przekazany. Nadawca otrzymał dostęp na 48 godzin.'
              : 'Informacja o odrzuceniu została przekazana nadawcy.'}
          </p>

          {isApproved && (
            <div className="bg-[#112840] rounded-2xl p-6 mb-8 text-left">
              <p className="text-[#D4A843] text-xs font-medium tracking-widest uppercase mb-3">
                Pobierz aplikację
              </p>
              <p className="text-[#E8E2F0] text-sm leading-relaxed mb-1">
                Zapisz wszystkie swoje rozmiary w jednym miejscu.
              </p>
              <p className="text-[#9B95A8] text-xs leading-relaxed mb-4">
                Otrzymaj <span className="text-[#E8E2F0]">2 darmowe pytania</span>{' '}
                o rozmiar po rejestracji.
              </p>
              <Link
                href="/auth/register"
                className="inline-block px-6 py-2.5 border border-[#9B7EC8]/30 text-[#9B7EC8] text-sm font-medium rounded-[14px] hover:bg-[#9B7EC8]/10 transition-colors"
              >
                Stwórz konto {SITE_NAME}
              </Link>
            </div>
          )}

          <Link
            href="/"
            className="text-[#9B95A8] hover:text-[#E8E2F0] text-xs transition-colors"
          >
            Strona główna
          </Link>
        </div>
      </div>
    );
  }

  // ── Main: Request Form ───────────────────────────────────────────

  const categoryLabel = CATEGORY_LABELS[request.requested_category] || request.requested_category;

  let heading = 'Prośba o rozmiar';
  let message = '';

  if (request.is_from_circle_member && request.is_anonymous) {
    heading = 'Prośba z kręgu zaufanych';
    message = `Ktoś z Twojego kręgu zaufanych chce kupić Ci prezent. Potrzebuje Twojego ${categoryLabel}.`;
  } else if (request.is_anonymous) {
    message = `Ktoś z Twoich znajomych chce kupić Ci prezent. Potrzebuje Twojego ${categoryLabel}.`;
  } else if (request.sender) {
    message = `${request.sender.display_name} chce kupić Ci idealny prezent. Potrzebuje Twojego ${categoryLabel}.`;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#061423] p-4">
      <div className="bg-[#0B1E33] rounded-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="px-10 pt-10 pb-6 text-center">
          <div className="w-16 h-16 rounded-full bg-[#112840] flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-[#D4A843]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
            </svg>
          </div>
          <p className="text-[#D4A843] text-xs font-medium tracking-widest uppercase mb-3">
            {SITE_NAME}
          </p>
          <h1 className="text-2xl font-light text-[#E8E2F0] mb-3" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
            {heading}
          </h1>
          <p className="text-[#9B95A8] text-sm leading-relaxed">
            {message}
          </p>
        </div>

        {/* Form */}
        <div className="px-10 pb-10">
          <div className="space-y-5">
            <div>
              <label
                htmlFor="size"
                className="block text-xs font-medium text-[#9B95A8] tracking-wide uppercase mb-2"
              >
                Twój rozmiar
              </label>
              <input
                id="size"
                type="text"
                value={sizeValue}
                onChange={(e) => setSizeValue(e.target.value)}
                placeholder="np. M, 42, 10.5"
                className="w-full px-4 py-3.5 bg-[#112840] text-[#E8E2F0] placeholder-[#4A5568] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D4A843]/40 transition-shadow text-sm"
                disabled={responding}
              />
            </div>

            <div className="bg-[#112840] rounded-xl p-4">
              <p className="text-[#9B95A8] text-xs leading-relaxed">
                <span className="text-[#D4A843]">Uwaga:</span>{' '}
                Nadawca będzie miał dostęp do Twojego rozmiaru przez 48 godzin.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => handleRespond('approve')}
                disabled={responding || !sizeValue.trim()}
                className="flex-1 px-6 py-3.5 bg-[#9B7EC8] text-white text-sm font-medium rounded-[14px] hover:bg-[#7A5BA8] disabled:bg-[#112840] disabled:text-[#4A5568] disabled:cursor-not-allowed transition-colors"
              >
                {responding ? 'Wysyłanie...' : 'Udostępnij rozmiar'}
              </button>
              <button
                onClick={() => handleRespond('reject')}
                disabled={responding}
                className="px-5 py-3.5 bg-transparent border border-[#3A3548] text-[#9B95A8] text-sm font-medium rounded-[14px] hover:bg-[#112840] hover:text-[#E8E2F0] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Odrzuć
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-10 py-5 bg-[#061423]/60">
          <p className="text-[#9B95A8] text-xs text-center">
            Nie masz jeszcze konta?{' '}
            <Link
              href="/auth/register"
              className="text-[#D4A843] hover:text-[#E8C45A] transition-colors"
            >
              Dołącz do {SITE_NAME}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
