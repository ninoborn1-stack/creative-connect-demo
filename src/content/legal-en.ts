import type { LegalTexts } from "@/content/legal-de";

// Legal texts EN (translation; the German version is legally binding). Placeholders: see legal-de.ts.

export const legalEn: LegalTexts = {
  common: {
    eyebrow: "Legal",
    updated: "Last updated",
    binding: "This is a translation for convenience. The German version is legally binding.",
    actingAs: "trading as",
    legalFormNote: "sole proprietorship",
  },
  imprint: {
    metaTitle: "Imprint",
    title: "Imprint",
    provider: "Information pursuant to § 5 DDG (German Digital Services Act)",
    contact: "Contact",
    email: "Email",
    phone: "Phone",
    noPhone: "The fastest way to reach us is by email.",
    vat: "VAT ID",
    vatLabel: "VAT identification number pursuant to § 27a of the German VAT Act",
    responsible: "Responsible for content pursuant to § 18 (2) MStV",
    sameAddress: "address as above",
    credits: "Image credits",
    creditsIntro: "The photos come from Unsplash and are used under the [Unsplash License](https://unsplash.com/license). The license does not require attribution, we list the sources anyway. Logo and graphics are our own designs, the icons come from [Lucide](https://lucide.dev/license) (ISC License).",
    creditsPhoto: "Photo",
    creditsBy: "by",
    sections: [
      { id: "streit", title: "Consumer dispute resolution", paras: ["We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board."] },
      { id: "inhalte", title: "Liability for content", paras: ["We create the content of this site with care but cannot guarantee that it is correct, complete and up to date. We are responsible for our own content under general law. If we learn of an infringement, we remove the content concerned without delay."] },
      { id: "links", title: "Liability for links", paras: ["This site links to a few external websites, such as the privacy notices of GitHub and Brevo. Their content is the sole responsibility of the respective provider. No infringements were apparent when the links were set. If we become aware of any, we remove the link."] },
      { id: "urheberrecht", title: "Copyright", paras: ["Texts, design and graphics on this site are protected by copyright. Any use beyond the statutory exceptions requires our consent. Third party photos are listed below under image credits."] },
      { id: "projekt", title: "About {appFull}", paras: ["{appFull} is a project of {company}. The app runs as a web app in an invite-only beta."] },
    ],
  },
  privacy: {
    metaTitle: "Privacy",
    title: "Privacy",
    sections: [
      {
        id: "verantwortlicher", title: "Controller", address: true,
        paras: [
          "The controller responsible for data processing on this website is:",
          "Contact for all privacy questions: {email}. We are not required to appoint a data protection officer.",
        ],
      },
      {
        id: "ueberblick", title: "In short",
        paras: [
          "This website is purely informational. It sets no cookies, stores nothing in your browser unless you ask it to and uses no tracking, no analytics and no advertising. Fonts, images and audio samples come from the same server as the site, nothing is loaded from third party servers when you visit. The only exception is the bot protection when you use the waitlist form.",
          "Beyond that, we only process personal data if you join the waitlist, apply for Backstage or email us.",
        ],
      },
      {
        id: "hosting", title: "Hosting on GitHub Pages",
        paras: [
          "The website is served via GitHub Pages, a service of GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA. The connection is encrypted via HTTPS.",
          "When you visit, GitHub processes technically necessary data in server logs, in particular your IP address, date and time, the requested address and details about your browser and operating system. This is needed to provide the site securely and reliably and to fend off attacks. The legal basis is our legitimate interest under Art. 6 (1) (f) GDPR.",
          "Data may be transferred to the USA in the process. GitHub is certified under the EU-US Data Privacy Framework, which is covered by an adequacy decision of the European Commission (Art. 45 GDPR). In addition, the standard contractual clauses in GitHub’s data protection agreement apply. See the [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) and the [GitHub Data Protection Agreement](https://github.com/customer-terms/github-data-protection-agreement).",
        ],
      },
      {
        id: "browser", title: "Storage in your browser",
        paras: [
          "The website itself sets no cookies and uses neither sessionStorage nor IndexedDB. The language you choose is only part of the address (/de/ or /en/). The state of the phone preview lives only in the memory of the open page and is gone after reloading.",
          "The only exception is the “Reduce motion” switch in the footer: if you turn it on, your browser remembers this choice in localStorage (entry “bg-motion”) so the site stays calm on your next visit. The entry stays on your device, is never sent to us and disappears when you turn the switch off or clear the site data. This is strictly necessary for the function you asked for (§ 25 (2) no. 2 TDDDG).",
          "If you use the waitlist form, the bot protection described below is added. Beyond that, we store nothing on your device and read nothing from it beyond what is technically required to deliver the site (§ 25 (2) TDDDG). That is why we need no consent and show no cookie banner.",
        ],
      },
      {
        id: "vorschau", title: "Interactive phone preview",
        paras: ["The app preview runs entirely in your browser and shows sample data, not real people. Anything you type there, such as a chat message, is neither stored nor transmitted."],
      },
      {
        id: "warteliste", title: "Waitlist",
        paras: [
          "If you join the waitlist, we process your name, your email address, your role (e.g. fan, artist, studio) and your city. Genres, a short bio, links to your profiles and up to 5 pictures and 2 audio files are optional. The language of the page and the time are added automatically.",
          "Purpose: we manage the waitlist, look at who you are and what you do, invite you to the app by email and prepare your profile. If you accept the invitation, you can use your details and files for your profile. Nothing is published unless you do it yourself. The legal basis is your consent (Art. 6 (1) (a) GDPR).",
          "**Where the data goes:** The form sends your details to our app. It runs on Vercel Inc. (USA); the database and file storage are with Supabase Inc. in Frankfurt am Main (EU). Your files are kept in private storage that only our team can see. Both providers act as processors on our behalf (Art. 28 GDPR). Where data reaches the USA in the process, the EU-US Data Privacy Framework and the standard contractual clauses apply. See [Vercel](https://vercel.com/legal/privacy-policy) and [Supabase](https://supabase.com/privacy). The connection to the app is only made when you submit the form.",
          "**Retention:** If we haven’t invited you after 12 months, we ask you by email whether you want to stay on the list. If you don’t answer, we delete your details and files 30 days later. After that only a checksum of your address remains, so that it isn’t imported again from an older list. An invitation is valid for 90 days. If you don’t create an account in that time, it expires and the same periods apply. If you don’t confirm your entry, we delete it after 7 days. If you create an account, we delete after 30 days any details and files you haven’t added to your profile.",
          "**Unsubscribing:** You can withdraw your consent at any time via the unsubscribe link in our emails or by writing to {email}. We then delete your details and files. Processing up to the withdrawal remains lawful. Only your email address stays stored with a block note so that you reliably get no more emails (Art. 6 (1) (f) GDPR).",
          "**Earlier entries:** If you signed up using the earlier form on this website, we continue to process your email address, your role, your city if you gave it, and the language and source, in order to inform you about {appFull} and invite you. You can withdraw this consent at any time too.",
        ],
      },
      {
        id: "turnstile", title: "Bot protection (Cloudflare Turnstile)",
        paras: [
          "We protect the waitlist form with Turnstile, a service of Cloudflare Inc., 101 Townsend Street, San Francisco, CA 94107, USA. Turnstile checks whether a human is filling in the form. To do so, Cloudflare processes your IP address and details about your browser and device, among other things.",
          "Turnstile is only loaded once you use the form. Simply visiting the page creates no connection to Cloudflare. The legal basis is our legitimate interest in fending off spam and misuse (Art. 6 (1) (f) GDPR). Access to your device is strictly necessary for this (§ 25 (2) no. 2 TDDDG). Cloudflare is certified under the EU-US Data Privacy Framework. To limit misuse, we also store a checksum of your IP address, usually for no more than one day. See the [Cloudflare privacy policy](https://www.cloudflare.com/privacypolicy/) and the [Turnstile addendum](https://www.cloudflare.com/turnstile-privacy-policy/).",
        ],
      },
      {
        id: "backstage", title: "Backstage application",
        paras: [
          "If you apply for Backstage, we process your email address, name, artist or company name, role, city, country and your links, optionally who referred you and your message, and automatically the language of the page and the source. If you name a person who referred you, we use their name only to check the referral.",
          "The purpose is to review your admission to Backstage and to contact you about your application. The legal bases are your consent (Art. 6 (1) (a) GDPR) and steps taken at your request prior to entering into a contract (Art. 6 (1) (b) GDPR).",
          "We keep the details until we decide on your admission. If you are not admitted, we delete them no later than six months after that decision; if you are admitted, we keep them until your membership ends. You can withdraw any time by writing to {email}.",
        ],
      },
      {
        id: "doi", title: "Double opt-in and records",
        paras: ["After you submit a form (waitlist or Backstage), you get an email with a confirmation link. Only once you confirm there is your entry valid or your application with us. As proof, we store the time of sign up and of confirmation and, for Backstage applications, the IP address used. The legal basis is our obligation to be able to prove consent (Art. 6 (1) (c) in conjunction with Art. 7 (1) GDPR) and our legitimate interest in preventing misuse (Art. 6 (1) (f) GDPR)."],
      },
      {
        id: "brevo", title: "Brevo as processor",
        paras: [
          "For Backstage applications, the earlier waitlist entries and sending the waitlist emails we use Brevo: Sendinblue SAS, 106 boulevard Haussmann, 75008 Paris, France. Brevo processes the data on our behalf in the EU under a data processing agreement pursuant to Art. 28 GDPR. See the [Brevo privacy policy](https://www.brevo.com/legal/privacypolicy/).",
          "Backstage application data is only sent to Brevo once you click submit. For the waitlist, Brevo only receives what is needed to send the email. Simply visiting the site creates no connection to Brevo.",
        ],
      },
      {
        id: "kontakt", title: "Contact by email",
        paras: ["If you email us, we process your details to handle the request. The legal basis is Art. 6 (1) (b) GDPR where it concerns a contract or a request about one, otherwise our legitimate interest in answering requests (Art. 6 (1) (f) GDPR). We delete the details once they are no longer needed and no statutory retention obligation applies."],
      },
      {
        id: "alter", title: "Minimum age",
        paras: ["The waitlist and Backstage applications are only open to people aged 16 or over (Art. 8 GDPR). By ticking the box in the form you confirm that you are at least 16."],
      },
      {
        id: "entscheidung", title: "No automated decisions, no obligation",
        paras: [
          "We make no automated decisions and do no profiling (Art. 22 GDPR). Invitations and Backstage applications are decided by people.",
          "You are under no legal or contractual obligation to give us data. Without the required fields, however, we cannot put you on the waitlist or review your application.",
        ],
      },
      {
        id: "rechte", title: "Your rights",
        paras: [
          "You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18) and data portability (Art. 20). You can withdraw consent at any time with effect for the future (Art. 7 (3)). An email to {email} is enough.",
          "You can also lodge a complaint with a data protection supervisory authority (Art. 77 GDPR). The authority responsible for us is the [{authorityName}]({authorityUrl}).",
        ],
      },
      {
        id: "widerspruch", title: "Right to object", highlight: true,
        paras: ["**Where we process data on the basis of our legitimate interest (Art. 6 (1) (f) GDPR), you can object at any time on grounds relating to your particular situation (Art. 21 GDPR).** We will then stop processing the data unless we can demonstrate compelling legitimate grounds that override your interests, or the processing serves to establish, exercise or defend legal claims."],
      },
      {
        id: "app", title: "The future app",
        paras: ["This policy only covers this website. The {appFull} app will have its own privacy policy at launch."],
      },
    ],
  },
};
