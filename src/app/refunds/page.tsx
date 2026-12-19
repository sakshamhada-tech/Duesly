import { APP_NAME } from "@/lib/brand";
import { LEGAL } from "@/lib/legal";
import { h2, LegalPage, list } from "@/components/legal/LegalPage";

export const metadata = { title: "Refund and Cancellation Policy" };

export default async function RefundsPage({ searchParams }: PageProps<"/refunds">) {
  const { from } = await searchParams;
  return (
    <LegalPage title="Refund and Cancellation Policy" from={from}>
      <p>This policy is part of the {APP_NAME} Terms of Use.</p>

      <h2 className={h2}>Free first month</h2>
      <p>Your first month is free and needs no payment details. If you stop during it, you pay nothing.</p>

      <h2 className={h2}>Cancelling</h2>
      <ul className={list}>
        <li>You can cancel at any time: simply don&apos;t pay for the next month, or delete your account from Settings → Delete account.</li>
        <li>There is no notice period and no cancellation fee.</li>
        <li>Before deleting, you can download everything from Settings → Export data.</li>
      </ul>

      <h2 className={h2}>Refunds</h2>
      <ul className={list}>
        <li>A month you have already paid for is not refunded if you cancel part-way through it. You keep full use until it ends.</li>
        <li>
          If you were charged by mistake, charged twice, or {APP_NAME} was unavailable for most of a month you paid for, write to us
          within 30 days and we will refund that month in full.
        </li>
        <li>Approved refunds are paid back to the original payment method within 7 working days.</li>
        <li>Nothing here takes away rights you have under Indian consumer law.</li>
      </ul>

      <h2 className={h2}>Contact</h2>
      <p>
        Refund requests and questions: <a className="underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. We reply within 48
        hours.
      </p>
    </LegalPage>
  );
}
