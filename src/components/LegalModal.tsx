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
} from 'lucide-react';
import { LegalTab } from './Footer';
import { CowboyHatIcon, CompassRoseIcon } from './WesternMotifs';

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

  return (
    <div
      id="legal-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="License, Terms & Privacy Center"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#140e09]/80 backdrop-blur-md overflow-y-auto safe-inset"
      onClick={onClose}
    >
      <div
        id="legal-modal-container"
        className="w-full max-w-4xl my-6 bg-[#f8efe0] dark:bg-[#1a120b] border border-[#c9b086] dark:border-[#38281a] rounded-2xl shadow-2xl text-[#24160b] dark:text-[#f5ead6] relative max-h-[92vh] flex flex-col overflow-hidden gpu-layer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="p-4 sm:p-6 border-b border-[#c9b086]/80 dark:border-[#38281a] bg-[#f4ead5] dark:bg-[#140e09] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#e8d6b6] dark:bg-[#261b12] border border-[#c9b086] dark:border-[#38281a] flex items-center justify-center text-[#8f341b] dark:text-[#d49a3a] shrink-0">
              <CowboyHatIcon className="w-6 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-western-display text-lg sm:text-xl font-bold text-[#24160b] dark:text-[#f5ead6] tracking-tight truncate">
                Frontier License &amp; Legal Ledger
              </h2>
              <p className="text-xs text-[#5e432c] dark:text-[#b59d7d] truncate">
                Wallpaper Usage License, Privacy Policy, DMCA &amp; Support
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#e8d6b6] hover:bg-[#dec79f] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6] border border-[#c9b086] dark:border-[#38281a] transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-3 border-b border-[#c9b086]/70 dark:border-[#38281a] flex items-center gap-2 overflow-x-auto shrink-0 bg-[#efe3c9]/70 dark:bg-[#160f09]">
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`pb-2.5 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'terms'
                ? 'border-[#8f341b] dark:border-[#d49a3a] text-[#8f341b] dark:text-[#d49a3a]'
                : 'border-transparent text-[#5e432c] dark:text-[#b59d7d] hover:text-[#24160b] dark:hover:text-[#f5ead6]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>License &amp; Terms</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`pb-2.5 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'privacy'
                ? 'border-[#8f341b] dark:border-[#d49a3a] text-[#8f341b] dark:text-[#d49a3a]'
                : 'border-transparent text-[#5e432c] dark:text-[#b59d7d] hover:text-[#24160b] dark:hover:text-[#f5ead6]'
            }`}
          >
            <Cookie className="w-3.5 h-3.5" />
            <span>Privacy Policy</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dmca')}
            className={`pb-2.5 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'dmca'
                ? 'border-[#8f341b] dark:border-[#d49a3a] text-[#8f341b] dark:text-[#d49a3a]'
                : 'border-transparent text-[#5e432c] dark:text-[#b59d7d] hover:text-[#24160b] dark:hover:text-[#f5ead6]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>DMCA Takedown</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`pb-2.5 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'contact'
                ? 'border-[#8f341b] dark:border-[#d49a3a] text-[#8f341b] dark:text-[#d49a3a]'
                : 'border-transparent text-[#5e432c] dark:text-[#b59d7d] hover:text-[#24160b] dark:hover:text-[#f5ead6]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Contact &amp; Inquiries</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs sm:text-sm text-[#3d2716] dark:text-[#d8c3a5] leading-relaxed custom-scrollbar">
          {/* TAB 1: LICENSE & TERMS OF SERVICE */}
          {activeTab === 'terms' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-3">
                <h3 className="font-western-display text-base font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
                  <span>Digital Wallpaper Personal Use License</span>
                </h3>
                <p>
                  PixelDrop grants you a free, non-exclusive license to download and use wallpapers from our archive as personal screen backgrounds on smartphones, desktop monitors, laptops, and tablets.
                </p>
                <div className="p-3.5 rounded-lg bg-[#8f341b]/10 dark:bg-[#8f341b]/20 border border-[#8f341b]/30 text-[#6e2410] dark:text-[#f3b6a4] text-xs">
                  <strong>Restrictions:</strong> You may not repackage, sublicense, resell, or redistribute raw wallpaper files in commercial wallpaper databases, print merchandise, or NFT marketplaces.
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-2">
                <h3 className="font-western-display text-base font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2">
                  <CompassRoseIcon className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
                  <span>Photographer &amp; Creator Rights</span>
                </h3>
                <p>
                  All photographs and artwork remain the intellectual property of their respective creators and partner archives (Pexels, Unsplash, Pixabay, Wallhaven). Creator credits and source links are displayed on every wallpaper card and detail modal.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: PRIVACY POLICY */}
          {activeTab === 'privacy' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-3">
                <h3 className="font-western-display text-base font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2">
                  <Cookie className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
                  <span>Google AdSense &amp; Third-Party Cookies</span>
                </h3>
                <p>
                  PixelDrop uses Google AdSense and trusted partners to keep this 4K wallpaper archive free. Third-party vendors may use cookies to serve ads based on prior visits to this or other websites.
                </p>
                <p className="text-[#5e432c] dark:text-[#b59d7d]">
                  You may opt out of personalized advertising at any time via{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#8f341b] dark:text-[#d49a3a] font-semibold underline inline-flex items-center gap-1"
                  >
                    Google Ads Settings <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  or{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#8f341b] dark:text-[#d49a3a] font-semibold underline inline-flex items-center gap-1"
                  >
                    aboutads.info <ExternalLink className="w-3 h-3" />
                  </a>.
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-2">
                <h3 className="font-western-display text-base font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#3d7a47] dark:text-[#7bc486]" />
                  <span>Local Storage &amp; Preferences</span>
                </h3>
                <p>
                  PixelDrop uses browser local storage solely to remember your theme choice (Parchment or Night Mode), saved favorite wallpapers, and cookie preferences. We do not collect or sell personal profiles.
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-2">
                <h3 className="font-western-display text-base font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
                  <span>GDPR &amp; CCPA Consumer Rights</span>
                </h3>
                <p>
                  Residents of the EEA and California hold rights regarding access, deletion, and restriction of personal data. PixelDrop does not sell personal information to third parties.
                </p>
              </div>

              <div className="text-xs text-[#5e432c] dark:text-[#b59d7d] pt-2 border-t border-[#c9b086]/60 dark:border-[#38281a] font-western-mono">
                Privacy inquiries: <strong className="text-[#24160b] dark:text-[#f5ead6]">privacy@pixeldrop.net</strong>
              </div>
            </div>
          )}

          {/* TAB 3: DMCA TAKEDOWN POLICY & FORM */}
          {activeTab === 'dmca' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-2">
                <h3 className="font-western-display text-base font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
                  <span>DMCA Compliance Statement</span>
                </h3>
                <p>
                  PixelDrop respects intellectual property and complies with 17 U.S.C. § 512. If you believe your copyrighted work has been improperly displayed, please file a notice below.
                </p>
              </div>

              {dmcaSubmitted ? (
                <div className="p-5 rounded-xl bg-[#3d7a47]/15 border border-[#3d7a47]/40 text-[#26542d] dark:text-[#a8e2b1] space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-[#3d7a47] dark:text-[#7bc486]" />
                    <span>Takedown Request Submitted</span>
                  </div>
                  <p className="text-xs">
                    Our copyright desk has received your request. We will review the provided URL and take action within 24–48 hours.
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
                      setDmcaError('Please complete all checkboxes and provide your electronic signature.');
                      return;
                    }
                    setDmcaError(null);
                    setDmcaSubmitted(true);
                  }}
                  className="space-y-3.5 p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a]"
                >
                  <h4 className="font-western-display text-sm font-bold text-[#24160b] dark:text-[#f5ead6]">
                    Takedown Notice Form
                  </h4>

                  {dmcaError && (
                    <div className="p-2.5 rounded-lg bg-[#8f341b]/15 border border-[#8f341b]/40 text-[#8f341b] dark:text-[#f3b6a4] text-xs flex items-center gap-2">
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
                      className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg px-3 py-2 text-xs text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a]"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Contact Email"
                      value={dmcaForm.email}
                      onChange={(e) => setDmcaForm({ ...dmcaForm, email: e.target.value })}
                      className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg px-3 py-2 text-xs text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a]"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="PixelDrop Infringing Wallpaper URL or ID"
                    value={dmcaForm.infringingUrl}
                    onChange={(e) => setDmcaForm({ ...dmcaForm, infringingUrl: e.target.value })}
                    className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg px-3 py-2 text-xs text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a]"
                  />
                  <input
                    type="url"
                    required
                    placeholder="Original Work URL or Proof of Copyright"
                    value={dmcaForm.originalUrl}
                    onChange={(e) => setDmcaForm({ ...dmcaForm, originalUrl: e.target.value })}
                    className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg px-3 py-2 text-xs text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a]"
                  />
                  <div className="space-y-2 text-xs text-[#5e432c] dark:text-[#b59d7d]">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={dmcaForm.goodFaith}
                        onChange={(e) => setDmcaForm({ ...dmcaForm, goodFaith: e.target.checked })}
                        className="mt-0.5 accent-[#8f341b] dark:accent-[#d49a3a]"
                      />
                      <span>I have a good faith belief that the use is unauthorized.</span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={dmcaForm.perjury}
                        onChange={(e) => setDmcaForm({ ...dmcaForm, perjury: e.target.checked })}
                        className="mt-0.5 accent-[#8f341b] dark:accent-[#d49a3a]"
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
                    className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg px-3 py-2 text-xs text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a] font-western-mono"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit DMCA Takedown Notice</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 4: CONTACT US */}
          {activeTab === 'contact' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-2">
                <h3 className="font-western-display text-base font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
                  <span>Contact PixelDrop Support</span>
                </h3>
                <p>
                  For partnerships, wallpaper feedback, or general support, use the form below or write to{' '}
                  <strong className="text-[#8f341b] dark:text-[#d49a3a]">support@pixeldrop.net</strong>.
                </p>
              </div>

              {contactSubmitted ? (
                <div className="p-5 rounded-xl bg-[#3d7a47]/15 border border-[#3d7a47]/40 text-[#26542d] dark:text-[#a8e2b1] space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-[#3d7a47] dark:text-[#7bc486]" />
                    <span>Message Sent</span>
                  </div>
                  <p className="text-xs">
                    Thank you! Your message has been received and our team typically replies within 24–48 hours.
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
                  className="space-y-3.5 p-4 sm:p-5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Your Name"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg px-3 py-2 text-xs text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a]"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Your Email"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg px-3 py-2 text-xs text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a]"
                    />
                  </div>
                  <select
                    value={contactForm.topic}
                    onChange={(e) => setContactForm({ ...contactForm, topic: e.target.value })}
                    className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg px-3 py-2 text-xs text-[#24160b] dark:text-[#f5ead6] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a]"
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
                    className="w-full bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] rounded-lg p-3 text-xs text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a] resize-y"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
        <div className="p-4 border-t border-[#c9b086]/70 dark:border-[#38281a] flex items-center justify-between text-xs text-[#5e432c] dark:text-[#b59d7d] shrink-0 bg-[#f4ead5] dark:bg-[#140e09]">
          <span className="font-western-mono">PixelDrop License &amp; Legal</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#4a2c18] hover:bg-[#5e3920] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#f8efe0] transition-colors cursor-pointer text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
