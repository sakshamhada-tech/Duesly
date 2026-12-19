import { APP_NAME } from "@/lib/brand";
import { LEGAL } from "@/lib/legal";
import { h2, LegalPage, list } from "@/components/legal/LegalPage";

export const metadata = { title: "Privacy Policy" };

export default async function PrivacyPage({ searchParams }: PageProps<"/privacy">) {
  const { from } = await searchParams;
  const mail = <a className="underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;
  return (
    <LegalPage title="Privacy Policy" from={from}>
      <p>
        This policy explains what {APP_NAME} stores, why, who else handles it, and your rights. {APP_NAME} is run by {LEGAL.operator}
        {" "}of {LEGAL.city}, India.
      </p>

      <h2 className={h2}>What we store</h2>
      <ul className={list}>
        <li><strong>Your account:</strong> the name, email address and account ID from your Google sign-in, and when you agreed to these terms.</li>
        <li><strong>Your business:</strong> its name, type, UPI ID, plans, message templates and reminder settings.</li>
        <li>
          <strong>Your members</strong> (entered by you): name, phone number, notes, plans, payments, attendance, and a record of
          reminders you sent.
        </li>
        <li><strong>Demo:</strong> the sample data and, if you enter it, your WhatsApp number. All deleted after 24 hours.</li>
        <li>
          <strong>Technical records:</strong> our hosting providers keep short-lived logs (such as IP address and browser type) to run
          and protect the service.
        </li>
      </ul>

      <h2 className={h2}>What we don&apos;t do</h2>
      <p>
        No ads, no analytics or tracking, no selling or sharing data for marketing. We never contact your members; reminders are sent
        by you from your own WhatsApp.
      </p>

      <h2 className={h2}>Why we use it</h2>
      <p>
        Only to provide {APP_NAME} to you: to sign you in, show and save your records, prepare reminders, keep the service secure,
        and contact you about your account. We use your account details with your consent, given when you agree to this policy. Your
        members&apos; details are processed on your behalf, as you instruct (you are responsible for their consent, as the Terms
        explain).
      </p>

      <h2 className={h2}>Cookies</h2>
      <p>
        One cookie keeps you signed in. Page scripts cannot read it, and it is only sent over HTTPS. Two short-lived cookies are used
        during Google sign-in. There are no advertising or tracking cookies.
      </p>

      <h2 className={h2}>Who else handles it</h2>
      <ul className={list}>
        <li><strong>Supabase:</strong> database and sign-in. Your data is stored in Mumbai, India.</li>
        <li><strong>Vercel:</strong> runs the website. Requests may be processed on its servers outside India.</li>
        <li><strong>Google:</strong> sign-in, under Google&apos;s own privacy policy.</li>
        <li><strong>Cloudflare Turnstile:</strong> the check that you are a person, when you start a demo.</li>
        <li><strong>WhatsApp:</strong> only when you choose to send a reminder, from your own phone, under WhatsApp&apos;s own policy.</li>
      </ul>
      <p>We may also disclose data where the law requires it.</p>

      <h2 className={h2}>Security</h2>
      <p>
        Everything travels over HTTPS. Each account can reach only its own data, enforced in the database itself. If a breach affects
        your data we will tell you and the authorities as the law requires.
      </p>

      <h2 className={h2}>Data retention and deletion</h2>
      <p>
        While your account is open. When you delete it, your business, members and sign-in record are removed straight away, and our
        encrypted daily backups that still contain them expire within 30 days. Demo data is deleted after 24 hours.
      </p>

      <h2 className={h2}>Your rights</h2>
      <ul className={list}>
        <li><strong>See and export:</strong> Settings → Export data gives you everything as CSV files.</li>
        <li><strong>Correct:</strong> edit any detail in the app.</li>
        <li>
          <strong>Erase a member:</strong> on a member&apos;s page, Erase member removes their name, phone, notes and attendance.
          Payment amounts and dates stay, without their name, so your totals remain correct.
        </li>
        <li>
          <strong>Withdraw consent and delete everything:</strong> Settings → Delete account. You can also write to us for any request.
        </li>
        <li>
          <strong>Complain:</strong> to our Grievance Officer below, and if you are not satisfied, to the Data Protection Board of
          India.
        </li>
      </ul>
      <p>Members who want to see, correct or remove their details should ask their gym, library or studio; we will help the owner do it.</p>

      <h2 className={h2}>Changes</h2>
      <p>If we change this policy in a way that matters, we will ask you to agree again before you continue using {APP_NAME}.</p>

      <h2 className={h2}>Contact and complaints</h2>
      <p>
        Grievance Officer: {LEGAL.grievanceOfficer}, {mail}. We acknowledge requests within 48 hours and aim to resolve them within one
        month.
      </p>
    </LegalPage>
  );
}
