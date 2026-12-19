import { APP_NAME } from "@/lib/brand";
import { LEGAL } from "@/lib/legal";
import { h2, LegalPage, list } from "@/components/legal/LegalPage";

export const metadata = { title: "Terms of Use" };

export default async function TermsPage({ searchParams }: PageProps<"/terms">) {
  const { from } = await searchParams;
  const mail = <a className="underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;
  return (
    <LegalPage title="Terms of Use" from={from}>
      <p>
        These terms are an agreement between you and {LEGAL.operator} of {LEGAL.city}, India, who runs {APP_NAME} (&ldquo;we&rdquo;).
        By ticking &ldquo;I agree&rdquo; you accept them and our Privacy Policy. If you use {APP_NAME} for a business, you confirm you
        may accept them for that business. You must be at least 18.
      </p>

      <h2 className={h2}>What {APP_NAME} does</h2>
      <p>
        {APP_NAME} helps you keep track of your members, their plans, payments and attendance, and prepares WhatsApp reminders
        that you send yourself, from your own phone. We never message your members.
      </p>

      <h2 className={h2}>Subscription and renewal</h2>
      <ul className={list}>
        <li>₹199 a month per business, with everything included. Your first month is free.</li>
        <li>Before your free month ends we will tell you how to pay. Nothing is charged automatically.</li>
        <li>
          Your subscription runs a month at a time. It renews only when you pay for the next month; there is no automatic
          renewal or charge.
        </li>
        <li>If a payment is not made, we may pause your account after telling you. You can still export your data for 30 days.</li>
        <li>We will give you at least 30 days&apos; notice before changing the price.</li>
        <li>
          Cancelling and refunds are explained in the <a className="underline" href="/refunds">Refund and Cancellation Policy</a>.
        </li>
      </ul>

      <h2 className={h2}>Your responsibilities</h2>
      <ul className={list}>
        <li>
          You decide what member details to store, and you must have a lawful reason and your members&apos; consent to store them
          and to message them. For a member under 18, you need consent from their parent or guardian.
        </li>
        <li>You are responsible for the messages you send, and for following WhatsApp&apos;s own terms. Do not send spam.</li>
        <li>Keep your Google account secure. Anything done after signing in with it is treated as done by you.</li>
      </ul>

      <h2 className={h2}>Acceptable use</h2>
      <p>You must not:</p>
      <ul className={list}>
        <li>use {APP_NAME} to send spam, threats, or messages to people who have not agreed to hear from you;</li>
        <li>store details you have no right to keep, or anything unlawful;</li>
        <li>try to reach another account&apos;s data, break in, test our security without written permission, or overload the service;</li>
        <li>copy, resell or reverse-engineer {APP_NAME}, or use bots to sign up, start demos or collect data;</li>
        <li>use the demo for anything other than trying {APP_NAME}.</li>
      </ul>
      <p>We may suspend accounts that break these rules, as described under Ending.</p>

      <h2 className={h2}>Your members&apos; data</h2>
      <p>
        Your members&apos; details belong to you. Under India&apos;s Digital Personal Data Protection Act, 2023 you are the
        &ldquo;data fiduciary&rdquo; for them, and we process them only on your behalf, to run {APP_NAME} for you. The Privacy Policy
        explains how.
      </p>

      <h2 className={h2}>The demo</h2>
      <p>
        &ldquo;Try a demo&rdquo; creates a sample gym with made-up members. It is deleted after 24 hours. If you enter your own
        WhatsApp number there, it is used only so demo reminders open a chat with you, and is deleted with the demo.
      </p>

      <h2 className={h2}>Availability and changes</h2>
      <p>
        We work to keep {APP_NAME} running and your data safe, but it is provided &ldquo;as is&rdquo; and we cannot promise it will
        always be available or free of errors. Keep your own copies of what matters (Settings → Export data). We may add, change or
        remove features. If we change these terms in a way that matters, we will ask you to agree again before you continue.
      </p>

      <h2 className={h2}>Liability</h2>
      <p>
        To the extent the law allows, we are not liable for indirect losses such as lost profit or lost business, and our total
        liability to you is limited to what you paid us in the three months before the claim. Nothing here limits liability that
        cannot be limited by law.
      </p>

      <h2 className={h2}>Ending</h2>
      <p>
        You can delete your account at any time from Settings → Delete account. We may suspend or close an account that breaks
        these terms; unless the law or a serious risk stops us, we will tell you first and let you export your data.
      </p>

      <h2 className={h2}>Law and disputes</h2>
      <p>These terms are governed by the laws of India. Courts in {LEGAL.city} have jurisdiction.</p>

      <h2 className={h2}>Contact and complaints</h2>
      <p>
        Grievance Officer: {LEGAL.grievanceOfficer}, {mail}. We acknowledge complaints within 48 hours and aim to resolve them
        within one month.
      </p>
    </LegalPage>
  );
}
