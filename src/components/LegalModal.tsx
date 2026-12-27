import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Scale,
  Mail,
  Cookie,
  Lock,
  Globe,
  CheckCircle2,
  Send,
  AlertCircle,
  ExternalLink,
  FileText,
} from 'lucide-react';
import { LegalTab } from './Footer';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: LegalTab;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'terms',
}) => {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  const [dmcaForm, setDmcaForm] = useState({
    name: '',
    email: '',
    owner: '',
    infringingUrl: '',
    originalUrl: '',
    goodFaith: false,
    perjury: false,
    signature: '',
  });
  const [dmcaSubmitted, setDmcaSubmitted] = useState(false);
  const [dmcaError, setDmcaError] = useState<string | null>(null);

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    topic: 'general',
    message: '',
  });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  if (!isOpen) return null;

  const inputClass =
    'w-full bg-white dark:bg-[#0f0f13] border border-[#e4e4e7] dark:border-[#2a2a35] rounded-xl px-3.5 py-2.5 text-xs text-[#111115] dark:text-[#f4f4f6] placeholder-[#71717a] dark:placeholder-[#71717a] focus:outline-none focus:border-[#e11d48]';

  const cardClass =
    'p-4 sm:p-5 rounded-2xl bg-[#fafafa] dark:bg-[#1a1a22] border border-[#e4e4e7] dark:border-[#262630] space-y-2.5';

  return (
    <div
      id="legal-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="License, Terms & Privacy Center"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 dark:bg-black/85 backdrop-blur-sm overflow-y-auto safe-inset"
      onClick={onClose}
    >
      <div
        id="legal-modal-container"
        className="w-full max-w-3xl my-6 bg-white dark:bg-[#141418] border border-[#e4e4e7] dark:border-[#262630] rounded-3xl shadow-2xl text-[#111115] dark:text-[#f4f4f6] relative max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#e4e4e7] dark:border-[#22222b] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#f1f1f4] dark:bg-[#1e1e26] flex items-center justify-center text-[#e11d48] shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold tracking-tight truncate">
                License, Privacy &amp; Support
              </h2>
              <p className="text-xs text-[#62626d] dark:text-[#a1a1aa] truncate">
                PixelDrop usage terms, cookies, DMCA &amp; contact
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] dark:bg-[#1e1e26] dark:hover:bg-[#2a2a35] text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 sm:px-6 pt-3 border-b border-[#e4e4e7] dark:border-[#22222b] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {[
            { id: 'terms' as LegalTab, label: 'License & Terms', icon: Scale },
            { id: 'privacy' as LegalTab, label: 'Privacy Policy', icon: Cookie },
            { id: 'dmca' as LegalTab, label: 'DMCA', icon: ShieldCheck },
            { id: 'contact' as LegalTab, label: 'Contact', icon: Mail },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`pb-2.5 px-3 text-xs font-medium flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === id
                  ? 'border-[#e11d48] text-[#111115] dark:text-white font-semibold'
                  : 'border-transparent text-[#62626d] dark:text-[#a1a1aa] hover:text-[#111115] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs sm:text-sm text-[#3f3f46] dark:text-[#d4d4d8] leading-relaxed custom-scrollbar">
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <div className={cardClass}>
                <h3 className="text-sm sm:text-base font-semibold text-[#111115] dark:text-[#f4f4f6] flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#e11d48]" />
                  <span>Personal Use License</span>
                </h3>
                <p>
                  PixelDrop grants you a free, non-exclusive license to download and use wallpapers as personal screen backgrounds on smartphones, desktop monitors, laptops, and tablets.
                </p>
                <div className="p-3.5 rounded-xl bg-[#e11d48]/8 border border-[#e11d48]/25 text-[#9f1239] dark:text-[#fda4af] text-xs">
                  <strong>Restrictions:</strong> You may not repackage, sublicense, resell, or redistribute raw wallpaper files in commercial wallpaper databases, print merchandise, or NFT marketplaces.
                </div>
              </div>

              <div className={cardClass}>
                <h3 className="text-sm sm:text-base font-semibold text-[#111115] dark:text-[#f4f4f6] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#e11d48]" />
                  <span>Creator Rights</span>
                </h3>
                <p>
                  All photographs and artwork remain the intellectual property of their respective creators. PixelDrop indexes publicly accessible media for personal discovery and attribution.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div className={cardClass}>
                <h3 className="text-sm sm:text-base font-semibold text-[#111115] dark:text-[#f4f4f6] flex items-center gap-2">
                  <Cookie className="w-4 h-4 text-[#e11d48]" />
                  <span>Google AdSense &amp; Third-Party Cookies</span>
                </h3>
                <p>
                  PixelDrop uses Google AdSense and trusted partners to keep this 4K wallpaper gallery free. Third-party vendors may use cookies to serve ads based on prior visits to this or other websites.
                </p>
                <p className="text-[#62626d] dark:text-[#a1a1aa]">
                  Opt out of personalized advertising anytime via{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#e11d48] font-medium hover:underline inline-flex items-center gap-1"
                  >
                    Google Ads Settings <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  or{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#e11d48] font-medium hover:underline inline-flex items-center gap-1"
                  >
                    aboutads.info <ExternalLink className="w-3 h-3" />
                  </a>.
                </p>
              </div>

              <div className={cardClass}>
                <h3 className="text-sm sm:text-base font-semibold text-[#111115] dark:text-[#f4f4f6] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#e11d48]" />
                  <span>Local Storage &amp; Preferences</span>
                </h3>
                <p>
                  Browser local storage is used solely to remember your Light/Dark theme, language, saved wallpapers, and cookie preferences. We do not collect or sell personal profiles.
                </p>
              </div>

              <div className="text-xs text-[#62626d] dark:text-[#a1a1aa] pt-1 font-mono">
                Privacy inquiries: <strong className="text-[#111115] dark:text-[#f4f4f6]">privacy@pixeldrop.net</strong>
              </div>
            </div>
          )}

          {activeTab === 'dmca' && (
            <div className="space-y-4">
              <div className={cardClass}>
                <h3 className="text-sm sm:text-base font-semibold text-[#111115] dark:text-[#f4f4f6] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#e11d48]" />
                  <span>DMCA Compliance Statement</span>
                </h3>
                <p>
                  PixelDrop respects intellectual property and complies with 17 U.S.C. § 512. If you believe your copyrighted work has been improperly displayed, please submit a notice below.
                </p>
              </div>

              {dmcaSubmitted ? (
                <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Takedown Request Submitted</span>
                  </div>
                  <p className="text-xs">
                    We will review the provided URL and respond within 24–48 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => setDmcaSubmitted(false)}
                    className="text-xs font-semibold underline cursor-pointer"
                  >
                    Submit another request
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!dmcaForm.goodFaith || !dmcaForm.perjury || !dmcaForm.signature.trim()) {
                      setDmcaError('Please complete all checkboxes and provide your signature.');
                      return;
                    }
                    setDmcaError(null);
                    setDmcaSubmitted(true);
                  }}
                  className={cardClass}
                >
                  <h4 className="text-sm font-semibold text-[#111115] dark:text-[#f4f4f6]">
                    Takedown Notice Form
                  </h4>

                  {dmcaError && (
                    <div className="p-2.5 rounded-xl bg-[#e11d48]/10 border border-[#e11d48]/30 text-[#be123c] dark:text-[#fda4af] text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{dmcaError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Your Full Legal Name"
                      value={dmcaForm.name}
                      onChange={(e) => setDmcaForm({ ...dmcaForm, name: e.target.value })}
                      className={inputClass}
                    />
                    <input
                      type="email"
                      required
                      placeholder="Contact Email"
                      value={dmcaForm.email}
                      onChange={(e) => setDmcaForm({ ...dmcaForm, email: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="PixelDrop Infringing Wallpaper URL or ID"
                    value={dmcaForm.infringingUrl}
                    onChange={(e) => setDmcaForm({ ...dmcaForm, infringingUrl: e.target.value })}
                    className={inputClass}
                  />
                  <input
                    type="url"
                    required
                    placeholder="Original Work URL or Proof of Copyright"
                    value={dmcaForm.originalUrl}
                    onChange={(e) => setDmcaForm({ ...dmcaForm, originalUrl: e.target.value })}
                    className={inputClass}
                  />
                  <div className="space-y-2 text-xs text-[#62626d] dark:text-[#a1a1aa]">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={dmcaForm.goodFaith}
                        onChange={(e) => setDmcaForm({ ...dmcaForm, goodFaith: e.target.checked })}
                        className="mt-0.5 accent-[#e11d48]"
                      />
                      <span>I have a good faith belief that the use is unauthorized.</span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={dmcaForm.perjury}
                        onChange={(e) => setDmcaForm({ ...dmcaForm, perjury: e.target.checked })}
                        className="mt-0.5 accent-[#e11d48]"
                      />
                      <span>I swear under penalty of perjury that this information is accurate.</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Type Full Name as Electronic Signature"
                    value={dmcaForm.signature}
                    onChange={(e) => setDmcaForm({ ...dmcaForm, signature: e.target.value })}
                    className={`${inputClass} font-mono`}
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-[#e11d48] hover:bg-[#f43f5e] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit DMCA Takedown Notice</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className={cardClass}>
                <h3 className="text-sm sm:text-base font-semibold text-[#111115] dark:text-[#f4f4f6] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#e11d48]" />
                  <span>Contact PixelDrop Support</span>
                </h3>
                <p>
                  For partnerships, feedback, or support, use the form below or write to{' '}
                  <strong className="text-[#e11d48]">support@pixeldrop.net</strong>.
                </p>
              </div>

              {contactSubmitted ? (
                <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Message Sent</span>
                  </div>
                  <p className="text-xs">
                    Thank you! Our team typically replies within 24–48 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSubmitted(false);
                      setContactForm({ name: '', email: '', topic: 'general', message: '' });
                    }}
                    className="text-xs font-semibold underline cursor-pointer"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setContactSubmitted(true);
                  }}
                  className={cardClass}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Your Name"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className={inputClass}
                    />
                    <input
                      type="email"
                      required
                      placeholder="Your Email"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <select
                    value={contactForm.topic}
                    onChange={(e) => setContactForm({ ...contactForm, topic: e.target.value })}
                    className={inputClass}
                  >
                    <option value="general">General Inquiry / Suggestion</option>
                    <option value="advertising">Advertising &amp; Partnerships</option>
                    <option value="dmca">DMCA / Copyright</option>
                    <option value="bug">Report an Issue</option>
                  </select>
                  <textarea
                    required
                    rows={4}
                    placeholder="Your message..."
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    className={`${inputClass} resize-y`}
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-[#e11d48] hover:bg-[#f43f5e] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Message</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Bar */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#e4e4e7] dark:border-[#22222b] flex items-center justify-between text-xs text-[#62626d] dark:text-[#a1a1aa] shrink-0">
          <span>PixelDrop</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-[#111115] hover:bg-[#27272a] dark:bg-[#f4f4f6] dark:hover:bg-white text-white dark:text-[#0b0b0d] transition-colors cursor-pointer text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
