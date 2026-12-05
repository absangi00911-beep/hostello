// Path: src/content/legal/privacy.ts
import type { LegalDocumentSource } from "@/lib/legal-markdown";

/**
 * The published Privacy Policy. The text is written in the "HostelLo Privacy Policy" doc. To change it, edit the doc,
 * export it as markdown, paste it between the backticks below (the text must not contain a
 * backtick or a dollar sign followed by a brace) and set `updated` to the date of the change.
 */
export const PRIVACY_POLICY: LegalDocumentSource = {
  updated: "2026-12-05",
  markdown: String.raw`
# HostelLo Privacy Policy

## 1. About this policy

**1.1 Who we are.** HostelLo (“HostelLo”, “we”, “us”) runs the HostelLo marketplace at hostello.pk, where Students find and book hostel rooms in Pakistan and Owners list them. This policy explains what personal information we collect through the website and app (the “Service”), why we collect it, who sees it, how long we keep it and what choices you have.

**1.2 In short.**

- We collect what we need to run bookings: your account details, your Bookings and payments, and the messages, reviews and posts you write.
- An Owner sees a Student’s contact details (email address and phone number) only after the Student has paid for a Booking with that Owner.
- We do not store card details. Payments are handled by Safepay.
- You can ask to see, correct or delete your information, and you can delete your account.

**1.3 Part of the Terms.** This policy is part of our Terms of Service at hostello.pk/terms. Words that start with a capital letter, such as Booking, Listing and Owner, mean what they mean there.

**1.4 Who it covers.** It covers everyone who uses the Service: Students, Owners and visitors who browse without an account.

**1.5 Questions.** Write to privacy@hostello.pk. Section 13 has our full contact details.

## 2. Information we collect

**2.1 What you give us.** Depending on how you use HostelLo, you give us:

- **Account details:** your name, email address and role (Student or Owner). You can also add a password, phone number, profile photo, short bio and city.
- **Booking details:** the Room, your check-in and check-out dates, the number of Guests and the price.
- **Payment details:** you enter these only on Safepay’s checkout page. We receive a payment reference and the result of the payment, not your card number.
- **Listings (Owners):** the hostel’s details, photos, Rooms, prices, house rules and location. Photos are re-processed when they are uploaded, which removes hidden data such as the location some cameras store in a photo.
- **Bank details (Owners):** an account title, account number and bank name, so that we can pay you (section 5.4).
- **Student verification (optional):** a student ID or enrolment document (section 5).
- **Messages, reviews and posts:** the messages you send, your reviews and Owner replies, and roommate posts (a short note, a budget and a move-in date).
- **Favourites and alerts:** the Listings you save, and the availability and price alerts you set.
- **When you write to us:** what you put in the contact form (name, email address, subject and message) or in an issue report (type, description, and a page link or email address if you add them).

**2.2 What we create.** As you use HostelLo, we create records about it: Booking, payment, refund and payout records, notifications to you, and the outcome of a verification request (whether you are marked as verified, and the date of the decision).

**2.3 What we collect automatically.** When you use the Service, we and our providers receive some technical information:

- **Network and browser details.** Our servers receive your IP address and basic browser details with every request. We use your IP address briefly to limit repeated sign-in and code attempts, and in our own logs we keep only a scrambled form of it. Our hosting provider also keeps standard server logs (section 4.2).
- **Usage events.** We record actions such as searching, viewing a Listing and starting a Booking, to see where people get stuck. Each event has its name, a random ID that your browser keeps for that tab only (section 6.3), the Listing or Booking it relates to, and a few details about the action. It does not include your name, email address or account ID.
- **Error reports and replays.** When something goes wrong, our error-monitoring provider, Sentry, receives a technical report of what failed. We set the tool to leave out user details, cookies and form contents, and we scrub email addresses, phone numbers and similar details from reports before they are sent. For a sample of visits, and for visits where an error happens, Sentry also records a replay of how the page behaved. In a replay all text is hidden and images and other media are blocked. While it records, the tool may keep a temporary identifier in your browser’s session storage.

**2.4 What others tell us.** We also learn about you from:

- Google, if you choose Google sign-in where it is offered: typically your name, email address and profile picture.
- Safepay: whether a payment succeeded, failed or was refunded, with its reference.
- Other users, for example when they report a Listing, review or roommate post, or write to us.

## 3. Why and how we use it

**3.1 To run the marketplace.** We use your information to create and secure your account, show and search Listings, hold Seats, take payment, confirm, cancel and refund Bookings, pay Owners, and let you message, review and post. Without it we could not provide the Service.

**3.2 To keep people safe and the Service fair.** We use it to review Listings, decide student verification requests, handle reports, spot fraud and abuse, limit repeated sign-in and code attempts, and enforce the Terms.

**3.3 To contact you.** We send service messages about your Bookings, payments, refunds, security codes and account, and the alerts you set. You can switch off optional emails, such as price-drop alerts (Terms section 11). We use SMS only for account security, such as one-time codes.

**3.4 To improve and protect the Service.** We use usage events (which do not include your name, email address or account ID) to see where people get stuck when searching and booking, and error reports to find and fix faults. We also use technical data to keep the Service secure and running.

**3.5 To meet legal duties and settle disputes.** We keep financial records, respond to lawful requests from courts and authorities, and use information when we need to establish or defend a legal claim.

**3.6 What we do not do.** We do not sell your personal information. We do not use it for third-party advertising.

## 4. Who sees your information

**4.1 Other people on HostelLo.** This is what other users can see (Terms section 15.2):

- **Owners** see a Student’s name, photo, email address, phone number (if the Student has added one) and Booking details once a Booking has been paid, so that the Owner can handle the Stay.
- **Students** see the name of the Owner they book with and, if the Owner has added one, the phone number on the Owner’s account.
- **Everyone**, including visitors without an account, can see Listings and Owner profiles. They show what the Owner has put there.
- **Roommate posts** are visible only to signed-in Students looking at that hostel. A post shows the poster’s name, photo and city, with the note, budget and move-in date they entered.
- **Reviews** show the reviewer’s name and photo.
- **Conversations:** the people in a conversation see each other’s name, photo and role, whether a Student is verified, and the messages. We may also read messages where we need to, for example to look into a report, keep people safe or enforce the Terms.
- **Photos:** Listing photos and profile photos are kept in public storage so that they can be shown on the Service. Anyone who has the link to a photo can open it.

People who receive your information this way must use it only for the Booking, Stay or conversation it was shared for (Terms section 15.3).

**4.2 Our service providers.** We use the providers below to run HostelLo. Each one handles your information to provide its service to us, and each has its own terms and privacy policy.

| Provider | What it does for us | Information it handles |
| --- | --- | --- |
| Safepay | Takes payments on its own checkout page and processes refunds | The amount and a payment reference from us. The payment details you enter at checkout go to Safepay, not to us |
| Neon | Hosts our database | The records described in section 2 |
| Vercel | Hosts the website and app | Requests to the Service, including IP addresses and browser details, and server logs |
| Cloudflare R2 | Stores files | Listing and profile photos (public storage) and verification documents (separate private storage) |
| Resend | Sends our emails | Your email address and what the email says |
| Twilio | Sends SMS codes | Your phone number and the code message |
| Upstash | Limits repeated attempts, keeps short-lived caches and triggers scheduled jobs | Short-lived technical keys that can include IP addresses and account IDs |
| Typesense | Powers Listing search | Public Listing details |
| Sentry | Monitors errors | Scrubbed error reports and masked replays (section 2.3) |
| Google | Sign-in, where we offer it | If you choose Google sign-in, your Google account details are sent to us, and Google learns that you signed in to HostelLo |

**4.3 Authorities and safety.** We may share information with courts, regulators, the police and other authorities where the law requires it, where we need it to establish or defend a legal claim, or where it is needed to protect someone from serious harm. We share only what is needed.

**4.4 If our business changes.** If HostelLo is sold, merged or reorganised, your information may move to the new owner. The new owner may use it only as this policy describes, unless it gives you notice of a change as section 12 explains.

## 5. Student verification documents and Owner bank details

These two kinds of information are more sensitive, so we handle them separately.

**5.1 Student verification is optional.** A Student can ask us to verify their student status by uploading a student ID or enrolment document (JPEG, PNG, WebP or PDF, up to 4 MB).

**5.2 Who can see the document.** Only the HostelLo review team. It is kept in a separate private storage area, and reviewers open it through a signed-in review screen. Owners and other Students cannot see it. What others can see is whether you are marked as a verified student.

**5.3 What we do with it.** We use it only to decide your request. We delete the document once we have approved or rejected the request. If nobody has reviewed a request within 60 days, it expires, we delete the document, and you can submit it again. A document that is uploaded but never submitted is removed within a day. We keep the outcome (whether you are verified, and the date of the decision) on your account until you delete it.

**5.4 Owner bank details.** Owners give us an account title, account number and bank name so that we can pay them. We use them only to send that Owner’s payouts. They can be seen by the Owner and by HostelLo staff who handle payouts. We keep an encrypted copy of the details used for each payout in the payout record. An Owner can change or remove their bank details at any time, and they are deleted when the account is deleted (section 7.3).

## 6. Cookies and similar technologies

**6.1 Cookies we use.** We use only the cookies that the Service needs to work: a session cookie that keeps you signed in, a security token that protects sign-in from forged requests, and short-lived cookies used while you sign in (for example to remember the page you were heading to). Because these are essential, there is no option to switch them off while you use the Service.

**6.2 Cookies we do not use.** We do not use advertising cookies or cookies that follow you across other websites.

**6.3 Session storage.** Our usage events use a random ID that your browser keeps for that tab only. It is not a cookie, it disappears when you close the tab, and it does not follow you between visits. We do not record usage events if your browser sends a Global Privacy Control or Do Not Track signal. Our error-monitoring tool may also keep a temporary identifier in your browser’s session storage while it records a visit (section 2.3).

**6.4 Other websites.** Safepay’s checkout and Google sign-in run on their own sites and may set their own cookies under their own policies.

**6.5 Your browser.** You can block or delete cookies in your browser settings. If you block the essential ones, you will not be able to stay signed in.

## 7. How long we keep information

**7.1 The general rule.** We keep personal information for as long as we need it for the reasons in section 3, or as long as the law requires. This table shows the main periods.

| Information | How long we keep it |
| --- | --- |
| Account details (name, email address, phone number, photo, bio, city and role) | Until you delete your account |
| Messages you send, reviews you write, favourites, alerts and notifications | Until you delete your account |
| Roommate posts | A post is shown for 30 days, and editing it starts the 30 days again. You can delete it at any time, and it is deleted with your account |
| Student verification documents | Deleted when we approve or reject the request, or after 60 days if nobody has reviewed it. A document that is uploaded but never submitted is removed within a day |
| Verification outcome (whether you are verified, and the date of the decision) | Until you delete your account |
| Owner bank details | Until you change or remove them, or delete your account |
| Records of Bookings, payments, refunds, payouts and plans | As long as we need them for accounting, tax, legal and dispute purposes. Your details in them are anonymised when you delete your account |
| Email verification links, password reset links and one-time codes | Short-lived. Expired ones are deleted every day |
| Contact messages and issue reports | In our support mailbox, as long as we need them to deal with the matter and keep a record of it |
| Usage events, error reports and server logs | As long as we need them for the purposes in section 3.4, and as our providers’ own retention settings allow |

**7.2 When we keep information longer.** We may keep information for longer than the table shows where we need it to follow the law, to deal with a dispute, report or legal claim that is still open, or to enforce the Terms. We then keep only what is needed, for as long as it is needed.

**7.3 After you delete your account.** You can ask us to delete your account under Terms section 18. We cannot delete it while a Booking is pending or a confirmed Stay has not ended, or while a payout, refund or plan payment is still being settled (Terms section 18.2). Once nothing is blocking the deletion:

- we sign you out everywhere, and you can no longer sign in;
- your Listings are taken off HostelLo;
- we delete your profile and the other information linked to your account: the messages you sent, favourites, alerts, notifications, reviews, roommate posts, linked sign-in accounts, any verification document and your bank details, including the encrypted bank details held in payout records;
- we keep records of Bookings, payments, refunds, payouts and plans where we need them for transaction history, with your account details anonymised. A Listing that has Bookings is kept with them.

Deletion happens in stages, so it can take a little while to finish. Once you have asked, it cannot be undone.

**7.4 Backups and providers.** Our providers may keep backup copies for a limited time after we delete information. Backups are not used to run the Service and are overwritten in the provider’s normal cycle. Safepay and our other providers may also keep their own records under their own policies.

## 8. Your choices and rights

**8.1 What you can do yourself.**

- Change your name, phone number, photo, bio and city in your profile.
- If you are an Owner, change or remove your bank details.
- Switch off optional emails, such as price-drop alerts, in your profile or with the unsubscribe link in the email. We will still send the service messages described in Terms section 11.
- Edit, pause or delete your availability alerts, and delete your roommate posts.
- Turn on Global Privacy Control or Do Not Track in your browser, and we will not record usage events (section 6.3).
- Delete your account from your account settings, where that option is available (Terms section 18). Otherwise write to us (section 8.2).

**8.2 What you can ask us to do.** Write to privacy@hostello.pk to ask us to:

- tell you what personal information we hold about you, and give you a copy;
- correct information that is wrong or out of date;
- delete your account and the information linked to it (section 7.3 says what we keep); or
- stop using your information for a purpose that the Service does not need, such as optional emails.

We do not have a self-service download tool. If you ask for a copy, we will send it to the email address on your account in a readable format.

**8.3 How we handle requests.** We will reply within 30 days. We may ask you to confirm that it is you, for example by writing from the email address on the account, so that we do not give your information to someone else. We do not charge for this. We may decline or limit a request if the law or our accounting records require us to keep the information, if it would reveal another person’s information, or if we need it to establish or defend a legal claim. If we do, we will tell you why.

**8.4 The law.** Pakistan does not currently have a single data protection law of general application. We handle your information as this policy describes and in line with the Pakistani laws that apply to us (Terms section 15.1). If a data protection law comes into force, we will follow it and update this policy.

## 9. Security

**9.1 What we do.** We protect your information with measures such as these:

- Passwords are stored only as salted hashes, never in readable form.
- Sign-in links and codes are short-lived and single-use, and we limit repeated sign-in and code attempts.
- Student verification documents are kept in a separate private storage area that only the review team can open.
- The bank details copied into payout records are encrypted.
- Access to administrative tools is limited to authorised staff.
- Our logs use scrambled identifiers instead of names, email addresses and IP addresses, and our error reports are scrubbed of common personal details, such as email addresses and phone numbers, before they are sent to our monitoring provider.

**9.2 What we ask of you.** Choose a strong password, keep it and your codes private, and sign out on shared devices. HostelLo will never ask for your password, your one-time codes or your card PIN (Terms section 14.3).

**9.3 No system is perfect.** No service can promise complete security. If a security incident is likely to harm you, we will tell you without unreasonable delay, and we will tell the authorities where the law requires it.

## 10. Where information is stored and sent

**10.1 Providers in other countries.** The providers listed in section 4.2 run servers in several countries, so your information may be stored or processed outside Pakistan. The laws there can differ from Pakistan’s.

**10.2 Our approach.** We choose providers that publish security and privacy commitments, and we send each one only what it needs to do its job. By using the Service you understand that your information will be handled in this way.

## 11. Children

HostelLo is for people who are 18 or over. If the person who will stay is under 18, a parent or legal guardian must create the account, make the Booking and accept the Terms (Terms section 3.1). We do not knowingly collect information from anyone under 18 who opens an account on their own. If you think that has happened, write to privacy@hostello.pk and we will delete the account.

## 12. Changes to this policy

We may update this policy when our practices, the Service or the law change. We will post the new version on this page with a new date. If a change is material, we will give you at least 14 days’ notice where we reasonably can, by email or in the app. If you keep using the Service after a change takes effect, you accept the updated policy. If you do not agree, you can delete your account (Terms section 18).

## 13. Contact us and complaints

**13.1 How to reach us.**

| For | Contact |
| --- | --- |
| Privacy questions and requests, including to see, correct or delete your information | privacy@hostello.pk |
| Help with Bookings, payments, reports and your account | support@hostello.pk, or the Contact page at hostello.pk/contact |
| Legal notices | legal@hostello.pk |

We reply by email.

**13.2 If you are not happy.** If you are not happy with how we have handled your information or a request, write to privacy@hostello.pk and we will look at it again. You can also complain to any authority or court in Pakistan that has the power to deal with the matter.
`,
};
