"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function ContactForm({
  t,
  defaultName = "",
  defaultEmail = "",
}: {
  t: Dictionary;
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [orderNumber, setOrderNumber] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSent(false);
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          orderNumber: orderNumber.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || t.contactPage.errorMessage);
      }
      setOrderNumber("");
      setMessage("");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.contactPage.errorMessage);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {sent && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>{t.contactPage.successMessage}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
          >
            {t.contactPage.nameLabel} *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.contactPage.namePlaceholder}
            className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
          >
            {t.contactPage.emailLabel} *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            maxLength={100}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.contactPage.emailPlaceholder}
            className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-order"
          className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
        >
          {t.contactPage.orderNumberLabel}
        </label>
        <input
          id="contact-order"
          type="text"
          maxLength={100}
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder={t.contactPage.orderNumberPlaceholder}
          className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="contact-message"
            className="block text-xs font-semibold text-[var(--ink)]"
          >
            {t.contactPage.messageLabel} *
          </label>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            {message.length}/500
          </span>
        </div>
        <textarea
          id="contact-message"
          required
          maxLength={500}
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t.contactPage.messagePlaceholder}
          className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[var(--accent-terracotta-dark)] disabled:opacity-60 sm:w-auto"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        {submitting ? t.contactPage.submitting : t.contactPage.submit}
      </button>
    </form>
  );
}
