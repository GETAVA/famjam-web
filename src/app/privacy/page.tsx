import type { Metadata } from "next";
import { CONTACT_EMAIL, LegalPage } from "@/components/LegalPage";
import { getLang, getT } from "@/lib/i18n/server";
import { PrivacyEs } from "./PrivacyEs";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.privacy };
}

export default async function PrivacyPage() {
  if ((await getLang()) === "es") return <PrivacyEs />;
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <>
          <b>The short version:</b> FamJam is a private space for your family. What you share is seen only by the
          family members you invite. We don&rsquo;t sell your information, we don&rsquo;t show ads, and we don&rsquo;t look
          at your family&rsquo;s photos, posts or messages. To improve FamJam, we count how the app is used — for example,
          &ldquo;a photo was shared in the evening&rdquo; — but never what was in it.
        </>
      }
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li><b>Your account:</b> your email address, so you can sign in.</li>
          <li>
            <b>Your family profile:</b> the name, relationship, photo or icon you choose. Your family can see these.
          </li>
          <li>
            <b>A few questions about you:</b> your age range, your role in the family, your gender (you can choose
            &ldquo;Prefer not to say&rdquo;) and how you heard about FamJam. These are never shown to your family.
          </li>
          <li>
            <b>What your family shares:</b> posts, photos, videos, comments, hearts, chat messages and any kid profiles a
            parent adds.
          </li>
          <li>
            <b>How the app is used:</b> which screens are opened, what kind of action happened (such as a post or a
            message), when, how long visits last, the type of device, and whether FamJam was opened from the home
            screen.
          </li>
          <li>
            <b>Approximate location:</b> your country, state and city, worked out from your internet connection, and your
            time zone. We never use GPS or collect your address.
          </li>
          <li>
            <b>Notifications:</b> if you turn them on, your phone&rsquo;s browser gives us an address to send them to, and
            we save your notification settings. Notifications show who did something and a short preview, like
            &ldquo;Rosa: See you Sunday!&rdquo;. You can change or turn them off anytime on the Family tab.
          </li>
          <li>
            <b>Where you came from:</b> if you arrived through a FamJam link on social media (like TikTok or Facebook), we
            save that tag on your account so we know which posts bring in new families.
          </li>
          <li>
            <b>Cookies:</b> only the ones needed to keep you signed in and remember which family you&rsquo;re viewing, your
            language and which link you arrived from. No advertising or tracking cookies.
          </li>
        </ul>
      </section>

      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To run FamJam: show your family&rsquo;s feed and chat, send sign-in emails, and keep your account secure.</li>
          <li>To understand and improve FamJam, using totals and trends — for example, how many families post each week.</li>
          <li>
            To share overall numbers with partners and investors, such as &ldquo;60% of families include a
            grandparent.&rdquo; These totals never identify you or your family.
          </li>
          <li>To keep FamJam safe and to follow the law.</li>
        </ul>
      </section>

      <section>
        <h2>What we never do</h2>
        <ul>
          <li>We never sell your personal information.</li>
          <li>We never show ads or share your information for advertising.</li>
          <li>We never make your family&rsquo;s photos, posts or messages public.</li>
          <li>We don&rsquo;t use your family&rsquo;s photos, posts or messages to train AI.</li>
        </ul>
      </section>

      <section>
        <h2>Who can see what</h2>
        <ul>
          <li>
            <b>Your family:</b> everything shared in a family is visible to that family&rsquo;s members, and only them. If
            you&rsquo;re in two families, each one only sees what&rsquo;s shared in it.
          </li>
          <li>
            <b>Our team:</b> we don&rsquo;t browse family content. We may access it only when you ask us for help, to look
            into a report of abuse, or when the law requires it.
          </li>
          <li>
            <b>Companies that help us run FamJam:</b> Supabase (secure database and photo storage), Vercel (website
            hosting) and Resend (sign-in emails). They process information only to provide their service to us.
          </li>
          <li><b>When the law requires it:</b> we may share information if required by a valid legal request.</li>
        </ul>
      </section>

      <section>
        <h2>Children</h2>
        <p>
          FamJam accounts are for adults 18 and older. Parents can add profiles for their children — a name, an optional
          label and a photo or icon — which only that family can see. Children don&rsquo;t have their own logins, and FamJam is
          not directed to children under 13. A parent can edit or remove their child&rsquo;s profile at any time. If we learn
          that a child under 13 has created an account, we will delete it.
        </p>
      </section>

      <section>
        <h2>Keeping your information safe</h2>
        <p>
          Information is encrypted while it travels to and from FamJam. Privacy rules built into our database make sure
          each family can only reach its own posts, photos and chat. No system is perfectly secure, so we also recommend
          keeping your own copies of photos that matter most to you.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>You can edit your name, photo and icon, and delete your own posts, at any time.</li>
          <li>You can leave a family from the Family tab.</li>
          <li>You can delete your account yourself from the Family tab (&ldquo;Delete my account&rdquo;).</li>
          <li>
            To see a copy of your information, correct it, or delete your account, email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We&rsquo;ll respond within 30 days. Deleted information is
            removed from backups on their normal schedule.
          </li>
          <li>
            Depending on where you live (for example, California), you may have additional privacy rights. We honor them
            for everyone, wherever you live.
          </li>
        </ul>
      </section>

      <section>
        <h2>How long we keep information</h2>
        <p>
          We keep your information while your account is open. When you delete your account, we delete your profile and
          the things you shared, except where we need to keep something to follow the law or resolve a dispute. Usage
          totals that don&rsquo;t identify anyone may be kept.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          If we make important changes to this policy, we&rsquo;ll tell you in the app before they take effect. Questions?
          Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>
    </LegalPage>
  );
}
