import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Service — PnP Boardgames",
};

export default function TermsOfServicePage() {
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
            TERMS OF SERVICE
          </h1>
          <p className="mt-2 font-semibold text-[var(--ink-muted)]">
            Last updated: December 15, 2026
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            1. General Information
          </h2>
          <p>
            These Terms of Service govern access to, browsing of and use of the PnP
            Boardgames platform, as well as the purchase of digital products offered
            through it.
          </p>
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
              <strong>Email:</strong>{" "}
              <a
                href="mailto:info@titanboardgames.com"
                className="text-[var(--accent-terracotta)] underline"
              >
                info@titanboardgames.com
              </a>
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
          <p>
            By accessing or using the platform, users agree to these Terms of
            Service.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            2. Description of the Service
          </h2>
          <p>
            PnP Boardgames is a platform specialising in the sale and distribution of
            Print &amp; Play (PnP) board games.
          </p>
          <p>
            The products offered are digital content that allows customers to
            download, print and use the components of the games they purchase.
          </p>
          <p>
            Unless expressly stated otherwise, products do not include physical
            components, printed materials or postal delivery.
          </p>
          <p>
            Each product may include information about its features, contents,
            language, file format and any other relevant usage details.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            3. User Registration and Accounts
          </h2>
          <p>
            Creating a user account may be required to make purchases or access
            certain platform features.
          </p>
          <p>Users agree to:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Provide accurate and up-to-date information.</li>
            <li>Keep their login credentials confidential.</li>
            <li>Not share their accounts with third parties.</li>
            <li>Notify us of any unauthorised use of their accounts.</li>
            <li>
              Use the platform lawfully and in accordance with these terms.
            </li>
          </ul>
          <p>
            PnP Boardgames reserves the right to suspend or terminate accounts in
            cases of fraudulent, abusive or otherwise prohibited activity, subject to
            applicable law.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            4. Digital Products and Downloads
          </h2>
          <p>
            All products offered on PnP Boardgames are digital unless expressly
            stated otherwise.
          </p>
          <p>
            Once payment has been successfully confirmed, customers will be able to
            access the relevant files through their user account or the download
            system provided by the platform.
          </p>
          <p>
            Users are responsible for having the devices, software and resources
            necessary to download, open and print the purchased files.
          </p>
          <p>
            Technical specifications and product requirements will be provided in
            the relevant product listing where applicable.
          </p>
          <p>
            PnP Boardgames does not guarantee compatibility with every existing
            device, operating system or software application.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            5. Prices and Payments
          </h2>
          <p>
            Product prices will be displayed in the currency indicated on the
            platform and will be those applicable at the time the order is placed.
          </p>
          <p>
            Applicable taxes and any additional charges will be displayed during
            checkout where required.
          </p>
          <p>
            Payments may be made using the payment methods available on the
            platform, including Stripe and PayPal.
          </p>
          <p>
            Payment transactions are processed by the respective payment providers
            and are subject to their own terms and privacy policies.
          </p>
          <p>
            An order will be considered confirmed once payment has been successfully
            authorised.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            6. Refund and Return Policy
          </h2>
          <p>
            Due to the digital nature of the products sold on PnP Boardgames, once
            the supply of digital content has begun, customers may lose their right
            of withdrawal provided that they have previously given their express
            consent to the start of the download and acknowledged that they lose
            this right once the supply begins, in accordance with applicable law.
          </p>
          <p>For this reason, returns will not be accepted for reasons such as:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Changing one&apos;s mind after starting the download.</li>
            <li>Accidentally purchasing a product.</li>
            <li>Having previously purchased the same game.</li>
            <li>
              Subjective dissatisfaction with a product that matches its description.
            </li>
          </ul>
          <p className="font-semibold">Defective Products or Download Issues</p>
          <p>
            This policy does not affect consumers&apos; statutory rights when
            digital content is not properly supplied, is defective, does not work or
            does not match its advertised specifications.
          </p>
          <p>
            In such cases, customers may contact our support team so that we can
            investigate the issue and provide an appropriate solution in accordance
            with applicable law.
          </p>
          <p className="font-semibold">Alternative Game Download Codes</p>
          <p>
            In certain situations, and as a goodwill gesture, PnP Boardgames may
            offer customers a free download code for another game available on the
            platform.
          </p>
          <p>
            This option may be offered, for example, to resolve certain issues or
            situations of dissatisfaction, whenever appropriate and accepted by the
            customer.
          </p>
          <p>
            The voluntary provision of these codes does not replace or limit
            consumers&apos; statutory rights and does not constitute a waiver of
            those rights.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            7. Intellectual Property and Usage Licence
          </h2>
          <p>
            Games, illustrations, text, documents, files and other content available
            on PnP Boardgames are protected by applicable intellectual property and
            copyright laws.
          </p>
          <p>
            Purchasing a digital game grants the customer a personal, non-commercial
            licence to use the product, unless the product listing expressly states
            otherwise.
          </p>
          <p>
            Unless expressly authorised by the relevant rights holder, users are
            prohibited from:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Redistributing or sharing purchased files with third parties.</li>
            <li>Reselling, publishing or commercially distributing copies of games.</li>
            <li>
              Uploading files to websites, download platforms or social networks.
            </li>
            <li>Modifying or adapting content for commercial distribution.</li>
            <li>Removing watermarks, credits or copyright notices.</li>
          </ul>
          <p>
            Purchasing a digital product does not transfer copyright or commercial
            exploitation rights to the customer.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            8. Acceptable Use of the Platform
          </h2>
          <p>
            Users agree to use PnP Boardgames responsibly and in compliance with
            applicable laws.
          </p>
          <p>The following activities are prohibited:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Using the platform for fraudulent purposes.</li>
            <li>
              Attempting to access other users&apos; accounts or information without
              authorisation.
            </li>
            <li>
              Interfering with or disrupting the operation of the website.
            </li>
            <li>
              Distributing malicious files or engaging in activities that compromise
              platform security.
            </li>
            <li>
              Using purchased products in a way that infringes the rights of their
              respective owners.
            </li>
          </ul>
          <p>
            PnP Boardgames reserves the right to take appropriate action to prevent
            and address such activities.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            9. Availability and Operation
          </h2>
          <p>
            PnP Boardgames will make reasonable efforts to keep the platform
            operational and ensure access to purchased products.
          </p>
          <p>
            However, uninterrupted availability cannot be guaranteed, as
            interruptions may occur due to maintenance, updates, technical issues
            or circumstances beyond our control.
          </p>
          <p>
            If customers experience problems accessing a purchase, they may contact
            our support team for assistance.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            10. Liability
          </h2>
          <p>PnP Boardgames shall not be responsible for issues arising from:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Improper use of digital products.</li>
            <li>Lack of compatible software or devices on the user&apos;s side.</li>
            <li>Internet connection problems beyond the platform&apos;s control.</li>
            <li>
              Issues caused by external services or technology providers, without
              prejudice to any applicable legal obligations.
            </li>
          </ul>
          <p>
            Nothing in these Terms shall limit consumers&apos; mandatory legal
            rights or exclude liabilities that cannot legally be excluded.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            11. Changes to These Terms
          </h2>
          <p>
            PnP Boardgames reserves the right to update or modify these Terms of
            Service to reflect changes in legislation, technology or platform
            operations.
          </p>
          <p>
            Any changes will be published on this page, together with the date of
            the latest update.
          </p>
          <p>
            The terms applicable to each purchase will be those accepted by the
            customer at the time the order is placed, without prejudice to any
            legally required changes.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            12. Personal Data Protection
          </h2>
          <p>
            Users&apos; personal data will be processed in accordance with our{" "}
            <Link
              href="/privacy-policy"
              className="text-[var(--accent-terracotta)] underline"
            >
              Privacy Policy
            </Link>
            , which explains what information we collect, how we use it and what
            rights users may exercise.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            13. Applicable Law and Jurisdiction
          </h2>
          <p>
            These Terms of Service shall be governed by Spanish law and applicable
            European Union legislation.
          </p>
          <p>
            In the event of a dispute, the parties shall submit to the courts having
            jurisdiction under applicable law, respecting any mandatory consumer
            jurisdiction rules.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            14. Contact Information
          </h2>
          <p>
            For any questions, issues or requests relating to these Terms or
            purchased products, please contact us:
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
