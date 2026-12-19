import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — PnP Boardgames",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] transition hover:text-[var(--accent-terracotta)]"
      >
        <ArrowLeft className="h-4 w-4" />
        PnP Boardgames
      </Link>

      <article className="space-y-6 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 text-sm leading-relaxed text-[var(--ink)] shadow-sm sm:p-10">
        <header className="border-b border-[var(--border-warm)] pb-4">
          <h1 className="font-display text-3xl font-bold text-[var(--ink)]">
            PRIVACY POLICY
          </h1>
          <p className="mt-2 font-semibold text-[var(--ink-muted)]">
            Last updated: December 15, 2026
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            1. Data Controller
          </h2>
          <p>
            In accordance with Regulation (EU) 2016/679, the General Data Protection
            Regulation (GDPR), and applicable data protection legislation, this
            Privacy Policy explains how PnP Boardgames collects, uses and protects
            personal information.
          </p>
          <p>The data controller is:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Business name:</strong> PnP Boardgames
            </li>
            <li>
              <strong>Owner:</strong> Titan Boardgames
            </li>
            <li>
              <strong>Address:</strong> Calle Pintor Stolz Valencia
            </li>
            <li>
              <strong>Email:</strong> info@titanboardgames.com
            </li>
            <li>
              <strong>Website:</strong>{" "}
              <a
                href="https://pnpboardgames.com"
                className="text-[var(--accent-terracotta)] underline"
              >
                https://pnpboardgames.com
              </a>
            </li>
          </ul>
          <p>Hereinafter referred to as the Data Controller.</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            2. Personal Data We Collect
          </h2>
          <p>
            PnP Boardgames may collect and process the following categories of
            personal information:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Identification data:</strong> first and last name.
            </li>
            <li>
              <strong>Contact information:</strong> email address.
            </li>
            <li>
              <strong>Account information:</strong> username and login credentials.
            </li>
            <li>
              <strong>Purchase information:</strong> purchased products, order
              history and transactions.
            </li>
            <li>
              <strong>Communication data:</strong> information voluntarily provided
              through contact forms or communications with our team.
            </li>
          </ul>
          <p>We only collect the information necessary to provide our services.</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            3. Purposes of Data Processing
          </h2>
          <p>Personal data is processed for the following purposes:</p>

          <div className="space-y-1">
            <p className="font-semibold">User account management</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Creating and managing user accounts.</li>
              <li>Providing access to the platform.</li>
              <li>Allowing users to view their purchase and download history.</li>
            </ul>
          </div>

          <div className="space-y-1">
            <p className="font-semibold">Purchases and sales management</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Processing orders placed through our online store.</li>
              <li>Managing payments for digital products.</li>
              <li>Providing access to purchased Print &amp; Play games.</li>
              <li>Sending purchase confirmations and order-related communications.</li>
            </ul>
          </div>

          <div className="space-y-1">
            <p className="font-semibold">Customer support</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Responding to questions, requests and issues.</li>
              <li>Handling complaints and support requests.</li>
            </ul>
          </div>

          <div className="space-y-1">
            <p className="font-semibold">Platform security and operation</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Maintaining platform security.</li>
              <li>Preventing fraudulent activities.</li>
              <li>Improving website performance and user experience.</li>
            </ul>
          </div>

          <div className="space-y-1">
            <p className="font-semibold">Marketing communications</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Sending news, promotions and updates about PnP Boardgames where the
                user has provided consent, whenever required by law.
              </li>
              <li>
                Allowing users to unsubscribe from marketing communications at any
                time.
              </li>
            </ul>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            4. Legal Basis for Processing
          </h2>
          <p>We process personal data on the following legal grounds:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Contractual necessity:</strong> to manage user accounts,
              purchases, payments and digital product downloads.
            </li>
            <li>
              <strong>Consent:</strong> for marketing communications where required
              and for technologies that require user consent.
            </li>
            <li>
              <strong>Legal obligations:</strong> to comply with tax, accounting and
              other applicable legal requirements.
            </li>
            <li>
              <strong>Legitimate interests:</strong> to ensure platform security,
              prevent fraud and protect our legal rights, provided that these
              interests do not override the user&apos;s rights and freedoms.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            5. Data Sharing and Third Parties
          </h2>
          <p>PnP Boardgames does not sell or rent personal data to third parties.</p>
          <p>
            We may share certain personal information with service providers
            involved in operating our platform, including:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Stripe:</strong> payment processing through bank cards and
              other supported payment methods.
            </li>
            <li>
              <strong>PayPal:</strong> management of payments made through its
              platform.
            </li>
            <li>
              <strong>Hosting and infrastructure providers:</strong> to store and
              maintain our platform and its data.
            </li>
            <li>
              <strong>Technology providers:</strong> services required for website
              operation, maintenance and security.
            </li>
          </ul>
          <p>
            These providers may only access the information necessary to perform
            their services and must comply with applicable data protection
            obligations.
          </p>
          <p>
            Personal data may also be disclosed to public authorities where legally
            required.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            6. International Data Transfers
          </h2>
          <p>
            Some of our technology and payment providers may be located outside the
            European Economic Area or may use infrastructure hosted in other
            countries.
          </p>
          <p>
            Where international transfers of personal data take place, they will be
            carried out in accordance with GDPR requirements and appropriate
            safeguards, such as European Commission adequacy decisions or Standard
            Contractual Clauses, where applicable.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            7. Data Retention
          </h2>
          <p>
            Personal data will be retained only for as long as necessary to fulfil
            the purposes for which it was collected.
          </p>
          <p>In particular:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Account information will be retained while the user&apos;s account
              remains active.
            </li>
            <li>
              Purchase and transaction records will be retained for the periods
              required by applicable tax and accounting regulations.
            </li>
            <li>
              Marketing data will be retained until the user withdraws consent or
              requests to stop receiving communications.
            </li>
            <li>
              Contact and support information will be retained for as long as
              necessary to handle requests and address potential legal
              responsibilities.
            </li>
          </ul>
          <p>
            After the relevant retention periods, data may be restricted or blocked
            for the legally required periods before being permanently deleted.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            8. Your Data Protection Rights
          </h2>
          <p>
            Users have the following rights regarding their personal data:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Right of access:</strong> to obtain information about the
              personal data we process.
            </li>
            <li>
              <strong>Right to rectification:</strong> to correct inaccurate or
              incomplete information.
            </li>
            <li>
              <strong>Right to erasure:</strong> to request the deletion of personal
              data where legally applicable.
            </li>
            <li>
              <strong>Right to object:</strong> to object to certain types of
              processing.
            </li>
            <li>
              <strong>Right to restriction:</strong> to request restrictions on the
              processing of their data.
            </li>
            <li>
              <strong>Right to data portability:</strong> to receive their personal
              data in a structured, commonly used format where applicable.
            </li>
            <li>
              <strong>Right to withdraw consent:</strong> to withdraw previously
              given consent at any time, without affecting the lawfulness of
              processing carried out before withdrawal.
            </li>
          </ul>
          <p>To exercise any of these rights, users can contact us at:</p>
          <p>
            <a
              href="mailto:info@titanboardgames.com"
              className="font-semibold text-[var(--accent-terracotta)] underline"
            >
              info@titanboardgames.com
            </a>
          </p>
          <p>
            Requests should specify the right being exercised and provide proof of
            identity where necessary.
          </p>
          <p>
            Users also have the right to lodge a complaint with the relevant data
            protection supervisory authority. In Spain, this is the Spanish Data
            Protection Agency (AEPD):{" "}
            <a
              href="https://www.aepd.es"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent-terracotta)] underline"
            >
              https://www.aepd.es
            </a>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            9. Cookies and Similar Technologies
          </h2>
          <p>
            PnP Boardgames may use cookies and similar technologies to ensure
            website functionality, remember user preferences, analyse platform
            usage and, where applicable, personalise content.
          </p>
          <p>
            Non-essential cookies will only be installed after the user has
            provided consent.
          </p>
          <p>
            Users can find detailed information about the cookies we use, their
            purposes and how to manage their preferences in our{" "}
            <Link
              href="/cookie-policy"
              className="font-medium text-[var(--accent-terracotta)] underline-offset-4 hover:underline"
            >
              Cookie Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            10. Data Security
          </h2>
          <p>
            PnP Boardgames implements reasonable technical and organisational
            measures to protect personal information against unauthorised access,
            loss, alteration or disclosure.
          </p>
          <p>
            However, no method of data transmission or storage can guarantee
            absolute security.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            11. Changes to This Privacy Policy
          </h2>
          <p>
            PnP Boardgames reserves the right to update this Privacy Policy to
            reflect changes in legislation, technology or the operation of the
            platform.
          </p>
          <p>
            Any changes will be published on this page, together with the date of
            the latest update.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            12. Contact Information
          </h2>
          <p>
            For any questions regarding this Privacy Policy or the processing of
            personal data, please contact us:
          </p>
          <p>
            <strong>Email:</strong>{" "}
            <a
              href="mailto:info@titanboardgames.com"
              className="text-[var(--accent-terracotta)] underline"
            >
              info@titanboardgames.com
            </a>
          </p>
          <p>
            <strong>Website:</strong>{" "}
            <a
              href="https://pnpboardgames.com"
              className="text-[var(--accent-terracotta)] underline"
            >
              https://pnpboardgames.com
            </a>
          </p>
        </section>
      </article>
    </div>
  );
}
