import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage } from "@/components/LegalPage";
import { getLang, getT } from "@/lib/i18n/server";
import { TermsEs } from "./TermsEs";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.terms };
}

export default async function TermsPage() {
  if ((await getLang()) === "es") return <TermsEs />;
  return (
    <LegalPage
      title="Terms of Use"
      intro={
        <>
          <b>The short version:</b> FamJam is for sharing with family. You own what you post. Be kind, only invite people you
          know, and don&rsquo;t share anything illegal. FamJam is new and still changing, so please keep your own copies of
          photos that matter most.
        </>
      }
    >
      <section>
        <h2>1. Using FamJam</h2>
        <p>
          By creating an account or using FamJam, you agree to these terms and our{" "}
          <Link href="/privacy">Privacy Policy</Link>. You must be 18 or older to have an account, use your real email
          address, and keep your account to yourself.
        </p>
      </section>

      <section>
        <h2>2. Families</h2>
        <ul>
          <li>Whoever starts a family is its admin. Admins can invite people, make a new invite link and remove members.</li>
          <li>Only invite people you know. Anyone with your family&rsquo;s invite link can ask to join, so share it privately.</li>
          <li>Everything shared in a family can be seen by everyone in that family.</li>
          <li>
            Free accounts can be part of up to 2 families and 2 friend groups. Free families and groups can have up to 15
            members (including kid profiles in families).
          </li>
          <li>
            Friend groups work like families. Fun titles people give each other (like &ldquo;Always Late&rdquo;) are meant
            to be kind; anyone can change their own title back.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Your content</h2>
        <p>
          You own the photos, videos, posts and messages you share. You give FamJam permission to store them and show them
          to the members of the family you shared them with — only so we can run the app for you. You&rsquo;re responsible
          for what you share, including making sure you have permission to share photos of other people. Parents are
          responsible for the kid profiles they add.
        </p>
      </section>

      <section>
        <h2>4. Rules</h2>
        <p>Don&rsquo;t use FamJam to:</p>
        <ul>
          <li>share anything illegal, or anything that sexualizes or endangers a child (we report this to the authorities);</li>
          <li>harass, threaten or bully anyone;</li>
          <li>pretend to be someone else;</li>
          <li>send spam, or try to break into accounts, families or our systems.</li>
        </ul>
        <p className="mt-2">We may remove content or suspend accounts that break these rules.</p>
      </section>

      <section>
        <h2>5. A new app</h2>
        <p>
          FamJam is in an early pilot. Features may change, appear or go away as we learn what families need. FamJam is
          free during the pilot. If we introduce paid plans, we&rsquo;ll show the price clearly and you&rsquo;ll choose
          whether to pay — you&rsquo;ll never be charged without agreeing first.
        </p>
      </section>

      <section>
        <h2>6. Ending your account</h2>
        <p>
          You can stop using FamJam at any time, and ask us to delete your account by emailing{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We may suspend or close accounts that break these terms.
        </p>
      </section>

      <section>
        <h2>7. The legal fine print</h2>
        <p>
          FamJam is provided &ldquo;as is.&rdquo; We work hard to keep it running and your memories safe, but we can&rsquo;t
          promise it will always be available or error-free, so please keep your own copies of important photos and videos.
          To the extent the law allows, FamJam is not liable for indirect or unexpected losses, and our total liability to
          you is limited to the greater of $100 or what you paid us in the past 12 months. These terms are governed by the
          laws of the State of Texas.
        </p>
      </section>

      <section>
        <h2>8. Changes and contact</h2>
        <p>
          If we change these terms in an important way, we&rsquo;ll let you know in the app before the change takes effect.
          Questions? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>
    </LegalPage>
  );
}
