// Path: src/content/legal/terms.ts
import type { LegalDocumentSource } from "@/lib/legal-markdown";

/**
 * The published Terms of Service. The text is written in the "HostelLo Terms of Service" doc. To change it, edit the doc,
 * export it as markdown, paste it between the backticks below (the text must not contain a
 * backtick or a dollar sign followed by a brace) and set `updated` to the date of the change.
 */
export const TERMS_OF_SERVICE: LegalDocumentSource = {
  updated: "2026-12-04",
  markdown: String.raw`
# HostelLo Terms of Service

HostelLo is a marketplace. You book and pay here, the hostel owner provides your stay, and these Terms explain who is responsible for what.

## 1. Welcome and acceptance

**1.1** HostelLo (“HostelLo”, “we”, “us”, “our”) runs an online marketplace at hostello.pk where students find and book hostel accommodation in Pakistan, and hostel owners list their properties. These Terms of Service (the “Terms”) are the agreement between you and HostelLo for using the website and everything on it (the “Service”).

**1.2** You agree to these Terms and to our [Privacy Policy](https://hostello.pk/privacy) when you create an account, make or accept a Booking, list a hostel, or otherwise use the Service. If you do not agree, do not use the Service.

**1.3** If you use the Service for a business, such as a hostel, you confirm that you can accept these Terms for that business.

**1.4** These Terms were last updated on 4 December 2026. We may change them as explained in section 23.

**1.5** Some features show extra rules where you use them, such as a hostel’s house rules or its cancellation policy. Those rules apply to that feature. If one conflicts with these Terms or with the law, these Terms and the law prevail.

**1.6** Agreeing electronically is as binding as signing on paper. You agree that our electronic records of your acceptance, your Bookings and your payments can be used as evidence.

## 2. Definitions

These capitalised words have the meanings below wherever they appear in these Terms.

| Term | What it means |
| --- | --- |
| Student | A person with a Student account who searches for hostels and makes Bookings. |
| Owner | A person or business with an Owner account who lists a hostel. The app also calls an Owner a “host”. |
| Listing | A hostel’s page on HostelLo, with its details, photos, house rules, Rooms, prices and Cancellation Policy. |
| Room | A type of room in a Listing, with its own monthly price and number of Seats. |
| Seat | One person’s place in a Room. |
| Guest | A person who will stay under a Booking. A Booking can have 1 to 4 Guests. |
| Booking | A request to stay in a Room for set dates, paid through HostelLo. It is not confirmed until the Owner confirms it. |
| Booking Amount | The full price of a Booking: the Room’s monthly price per Seat × the number of months × the number of Guests. |
| Stay | The period from a Booking’s check-in date to its check-out date. |
| Cancellation Policy | The Flexible, Standard or Strict refund rules an Owner picks for a Listing (section 7). |
| Content | Anything you post or upload, such as photos, Listing text, reviews, messages and roommate posts. |
| Safepay | The payment provider we use to take payments and send refunds. |
| Pro Plan | The paid Owner plan described in section 8. |
| Privacy Policy | Our policy on personal information, at hostello.pk/privacy. |
| Pakistan time | Pakistan Standard Time (UTC+5). Dates and deadlines in these Terms use Pakistan time unless we say otherwise. |

## 3. Eligibility and accounts

**3.1 Age.** You must be at least 18 to create an account. If the person who will stay is under 18, a parent or legal guardian must create the account, make the Booking and accept these Terms, and is responsible for the Stay.

**3.2 Account types.** You choose a Student or Owner account when you sign up. Only Student accounts can make Bookings, write reviews, start conversations with Owners and post roommate requests. Only Owner accounts can list hostels.

**3.3 Signing in.** You can sign in with your email and password, with a one-time code sent to your email, or, where we offer it, with Google. Keep your sign-in details private. You are responsible for everything done through your account, so tell us straight away if you think someone else has used it.

**3.4 Accurate details.** Give us accurate information, including your name, your email address and, if you add one, your phone number, and keep it up to date. Do not pretend to be someone else, and do not open an account to get around a suspension or a limit.

**3.5 Verification.** We may ask you to verify your email address with a link and your phone number with a code sent by SMS. Students can also choose to verify their student status (section 15.4). Verification means we checked one thing about you. It is not an endorsement and it is not a background check.

**3.6 Account security.** To protect accounts, we may limit sign-in attempts, ask you to sign in again, or require a password reset.

## 4. What HostelLo is

**4.1 A marketplace.** HostelLo is an online marketplace. Owners list hostels, and Students find, book and pay for them here. We do not own, run, inspect or control any hostel.

**4.2 The stay is between Student and Owner.** A confirmed Booking creates an accommodation arrangement between the Student and the Owner for the Stay. HostelLo is not a party to it. We are not the Owner’s agent, landlord or insurer, and nothing in these Terms creates a tenancy, lease or employment relationship with HostelLo.

**4.3 What we are responsible for.** We run the platform, take payments through Safepay, refund Students in the cases set out in section 7, and pay Owners under section 9. Everything else about a Stay is between the Student and the Owner.

**4.4 Owners are independent.** Owners are independent individuals or businesses. Each Owner alone is responsible for its Listing, its hostel, and the services and conditions of the Stay, including safety, cleanliness, house rules and legal compliance.

**4.5 What a “Verified” badge means.** When a Listing shows a “Verified” badge, a HostelLo administrator checked, at the time of review, that the Owner is allowed to list the property, that the address and location are correct, that the description, rooms and prices are accurate, and that the photos show the property. The badge is not a guarantee of quality, safety or legality, or that nothing has changed since the check.

**4.6 Featured placement.** Owners on the Pro Plan can get featured placement in search results. Featured placement is a paid plan benefit, not a recommendation from us.

## 5. Searching and booking

**5.1 Search and availability.** You can search Listings by city, price, gender category, amenities and other filters. The availability we show is checked when you search and again when you create a Booking, so it can change in between.

**5.2 Who a Listing is for.** Each Listing is marked for male, female or mixed Guests. Book only a Listing that is open to all of your Guests.

**5.3 Making a Booking.** A signed-in Student picks a Room, a check-in date, a check-out date and the number of Guests (1 to 4). The Stay must:

- be a whole number of calendar months, from 1 to 24;
- meet the Listing’s minimum and maximum stay; and
- start today or later in Pakistan time.

**5.4 How months are counted.** Check-out falls on the same day of the month as check-in. If the later month is shorter, check-out is its last day. For example, a one-month Stay that starts on 31 January ends on the last day of February.

**5.5 Price.** The Booking Amount is fixed when you create the Booking. It is the Room’s monthly price per Seat × the number of months × the number of Guests, in whole Pakistani rupees (PKR). We show it before you pay. If the Owner changes the price later, your Booking Amount does not change.

**5.6 How a Booking works.**

1. You create the Booking, and we hold the Seats for you.
2. You pay through Safepay. If you have not paid within about 30 minutes, we cancel the Booking and release the Seats. If a payment attempt fails, you have about 30 minutes from the failure to try again.
3. When Safepay confirms your payment, your request goes to the Owner. The Owner has 24 hours from that confirmation to confirm or decline it.
4. If the Owner confirms, your Booking is confirmed. If the Owner declines, or does not respond within 24 hours, we cancel the Booking and refund you in full (section 7).
5. After check-out, the Booking is marked completed. You can then review the hostel (section 10), and the Owner becomes eligible for payout (section 9).

**5.7 A Booking is a request until it is confirmed.** Do not travel or make plans around a Stay until your Booking shows as confirmed. Pay only through the HostelLo checkout.

**5.8 Guests.** You must have each Guest’s agreement to be included, and you are responsible for their behaviour. Owners may ask each Guest to show identification on arrival, as the law or the house rules require.

**5.9 House rules.** Guests must follow the Listing’s house rules and the Owner’s reasonable instructions, and must respect other residents.

**5.10 Changes.** You cannot change the dates or Room of a Booking. To change them, cancel the Booking under section 7 and make a new one.

**5.11 Other charges.** HostelLo collects only the Booking Amount. Deposits, utilities, meals and similar charges are covered in section 14.4.

## 6. Payments, fees and taxes

**6.1 Currency and method.** All prices are in Pakistani rupees (PKR). You pay online through the secure Safepay checkout, using the payment methods Safepay offers at that time. We do not store your card or wallet details. Safepay handles them under its own terms.

**6.2 Fees on Bookings.** At the date of these Terms, we do not add a booking fee or service charge to the Booking Amount, so you pay the amount shown at checkout. If we introduce a fee, we will show it before you pay, and it will not apply to Bookings you have already made. Safepay or your bank may charge you their own fees, which we do not control.

**6.3 Authority to pay.** By paying, you authorise us and Safepay to charge the Booking Amount to the payment method you choose. You confirm that you have the right to use that payment method.

**6.4 How we hold your payment.** We collect the Booking Amount on the Owner’s behalf. When you pay it through HostelLo, you have paid the Owner the room rent for that Booking. We hold the money until after your check-out and then pay the Owner under section 9. If the Booking is cancelled, we refund you under section 7.

**6.5 Failed or unclear payments.** If a payment fails, the Booking is not paid. If you were charged but the Booking does not update, do not pay again. Wait a few minutes, check the Booking page, and contact us if it still has not updated.

**6.6 Taxes.** We do not add tax on top of the Booking Amount. The Owner is responsible for any tax that applies to the Stay or to the Owner’s income, and for including any tax the Owner must charge in the Listing price.

**6.7 Disputed payments.** If you ask your bank or Safepay to reverse a payment, tell us first so that we can help. We may cancel the Booking and suspend your account while the dispute is open.

## 7. Cancellations, refunds and late payments

**7.1 Cancellation Policy.** Every Listing has a Cancellation Policy: Flexible, Standard or Strict. The Owner picks it, and we show it before you book. The policy shown when you create a Booking is the one that applies to that Booking, even if the Owner changes the Listing later.

**7.2 When a Student can cancel.**

- You can cancel in the app while your Booking is unpaid, paid and waiting for the Owner’s response, or confirmed, up to check-out.
- You cannot cancel after check-out.
- You cannot cancel online once your Booking has been included in an Owner payout batch. Contact us instead.

**7.3 Refunds when a Student cancels.**

| If you cancel | You are refunded |
| --- | --- |
| Before you have paid | Nothing to refund. The Seats are released. |
| After paying, before the Owner confirms | 100% of the amount you paid |
| A confirmed Booking | The share set by the Cancellation Policy in the table below |

| Cancellation Policy | 100% refund | 50% refund | No refund |
| --- | --- | --- | --- |
| Flexible | At least 48 hours before check-in | At least 24 hours but less than 48 hours before check-in | Less than 24 hours before check-in, or after check-in |
| Standard | At least 7 days before check-in | At least 72 hours but less than 7 days before check-in | Less than 72 hours before check-in, or after check-in |
| Strict | Not available | At least 14 days before check-in | Less than 14 days before check-in, or after check-in |

**7.4 How time is counted.** We count the time before check-in to 5:00 a.m. Pakistan time on your check-in date. The refund is worked out on the amount you paid and rounded to the nearest whole rupee.

**7.5 When the Owner or we cancel.** You are refunded in full if the Owner declines your Booking, if the Owner does not respond within 24 hours, or if we cancel a paid Booking for a reason that is not your fault, such as the Owner being unable to provide the accommodation.

**7.6 Amounts that are not refunded.** The part of the Booking Amount that is not refunded under the Cancellation Policy is not returned to the Student. It is kept as a cancellation charge for the Seats that were reserved. As between the Owner and HostelLo, we decide how that amount is allocated.

**7.7 How refunds are paid.** Refunds go back to the payment method you used, through Safepay. Once a refund has been sent, your bank or payment provider usually takes 3 to 10 business days to show it. If Safepay does not confirm a refund straight away, we check it manually and update your Booking page.

**7.8 Leaving early.** No refund is given for leaving a Stay early, for unused time, or for not turning up, except as the Cancellation Policy provides for cancelling before check-in.

**7.9 Payments that arrive late.** Sometimes a payment reaches us after a Booking has been cancelled or has expired. Please do not pay for a Booking that is cancelled or expired. If a late payment does arrive, there are two possible outcomes. If every Seat for your whole Stay can still be reserved and the Listing is still available, we reinstate the Booking as a paid request that waits for the Owner’s response. If not, the Booking stays cancelled and we refund the payment in full. We tell you in the app which outcome applies, but we cannot promise how long a refund review will take.

**7.10 Questions about a refund.** If you think a refund is wrong, contact us with your Booking details and we will review it.

**7.11 Owners.** An Owner cannot cancel a Booking after confirming it. See section 8.6.

## 8. Using HostelLo as an Owner

**8.1 Who can list.** You may list a property only if you own it or are authorised by its owner to list and rent it out. You are responsible for every licence, registration, permission, safety standard and tax that applies to running the hostel and to listing it.

**8.2 Listing content.** Your Listing must be accurate, complete and up to date. That includes the hostel’s name, description, address and location, photos, Rooms, prices, Seat counts, minimum and maximum stay, gender category, amenities, house rules, Cancellation Policy and any extra charges (section 14.4). Photos must show the actual property. You can add up to 15 photos per Listing, each up to 4 MB, in JPEG, PNG or WebP format. Do not list a Seat you cannot provide.

**8.3 Review of Listings.** New Listings go through our review before they appear in search. If you change the details of a live Listing, such as its description, photos, Rooms or prices, it goes back into review. While a Listing is under review it does not appear in search and cannot be booked. We may approve, reject, suspend or remove any Listing at any time, for example because it is inaccurate, unsafe or unlawful, or is the subject of complaints. We may mark a Listing “Verified” after the checks described in section 4.5.

**8.4 Cancellation Policy.** You choose Flexible, Standard or Strict for each Listing. It applies to Bookings as set out in section 7. A Listing cannot be booked until it has a Cancellation Policy.

**8.5 Responding to Bookings.** When a Student’s payment is confirmed, you have 24 hours to confirm or decline the request. If you do not respond in time, we cancel the Booking and refund the Student in full. The 24 hours run from our confirmation of payment, whether or not you saw our email, so check your Owner workspace regularly. Repeated late or missed responses may lead us to limit or suspend your Listing.

**8.6 Honouring Bookings.** If you confirm a Booking, you must provide the Seats described for the whole Stay. You cannot cancel a confirmed Booking in the app. If you truly cannot honour one, contact us at once. We may cancel it and refund the Student in full, hold or cancel the related payout, and suspend your Listing or account.

**8.7 Dates and Rooms.** You can block dates and edit Rooms. The Service will not let you remove a Room, reduce its capacity or block dates in a way that would cancel a Seat that is already held or booked.

**8.8 Plans and fees.**

- The Free plan includes 1 Listing, basic analytics and standard search placement.
- The Pro Plan costs PKR 3,000 per month. It includes unlimited Listings, featured placement in search, full analytics and priority support.
- Pro lasts one calendar month from the day we receive your payment. It does not renew automatically. To renew, pay again. If you renew before the grace period below ends, the new month starts when the previous month ended.
- After a Pro month ends, you have a 7-day grace period. Then your account returns to the Free plan. If you have more than one Listing at that point, you cannot submit new Listings until you are within the Free limit.
- You pay Pro fees in advance through Safepay. They are not refundable once the month has started, unless the law requires otherwise or we charged you by mistake.
- At the date of these Terms, we do not charge Owners a commission on Bookings. If we introduce one, we will give you notice, and it will apply only to Bookings made after the change.

**8.9 Student information.** For each paid Booking, you can see the Student’s name, email address and, if given, phone number. Use that information only to manage the Booking and the Stay. See section 15.

**8.10 Compliance.** You must follow the law, including laws on safety, guest registration and consumer protection, and you must not discriminate against Guests on any ground the law prohibits. A hostel for male or female Guests only may say so in its Listing.

## 9. Owner payouts

**9.1 Our role.** You authorise HostelLo to collect Booking Amounts for your Listings through Safepay and to hold them until they are paid out under this section.

**9.2 When a Booking can be paid out.** A Booking is eligible for payout when all of these are true:

- it is confirmed or completed;
- the Student’s payment was received;
- its check-out date has passed; and
- it has not already been included in a payout.

**9.3 How we pay.** After a Stay ends, we pay eligible Bookings in batches, by bank transfer to the account saved in your Owner workspace. HostelLo reviews and approves each batch before it is paid. You can see every batch and its status under Earnings. We do not promise a particular payout date.

**9.4 Timing.** We show current payout timing in your Owner workspace. Payouts start for your account only once you have saved your bank details and we have told you that payouts are open.

**9.5 What you are paid.** For each Booking, we pay the Booking Amount the Student paid, less (a) any refund, chargeback or reversal on that Booking, (b) any fee or commission we have told you applies to it, and (c) any amount you owe us. A Booking that was cancelled is not paid out in the normal way. Section 7.6 explains what happens to any amount that is not refunded.

**9.6 Holds and set-off.** We may deduct amounts you owe us from any payout. We may also hold a payout for a Booking while we look into a complaint, suspected fraud or safety concern about it, or while a Student disputes the payment.

**9.7 Bank details.** You are responsible for giving us correct bank details (account title, account number and bank name) and keeping them up to date. We are not responsible for a payment sent to details you gave us. We may ask for extra checks before paying, and changing your details may delay a payout.

**9.8 Taxes.** You are responsible for your own taxes. Where the law requires it, we may withhold or deduct tax from payouts and report to the authorities.

## 10. Reviews, messages and roommate posts

**10.1 Reviews.** Only a Student who has completed a Stay at a hostel can review it, and only once per hostel. A review has a rating from 1 to 5, optional ratings for cleanliness, location, value and safety, and a comment of 20 to 1,000 characters. Your review shows the name on your account.

**10.2 Review rules.** Write honestly and from your own stay. Do not offer or accept payment or other benefits for a review, threaten anyone over one, or include other people’s private information. An Owner must not review its own hostel, and must not ask Students to change or remove a review in return for a refund or any other benefit. An Owner can post one public reply to a review. We may remove a review that breaks these Terms. We do not remove a review just because it is negative.

**10.3 Messages.** A Student can start a conversation with the Owner of an active Listing, and the Owner can reply. Messages can be up to 2,000 characters. Through the Service, only the two people in a conversation can read it. Use messages for the Booking and the hostel, not for spam, harassment or unlawful content. We may review messages that are reported to us, or that we need to see to investigate fraud, safety or legal matters.

**10.4 Roommate posts.** A Student can post to look for a roommate at a particular hostel, with a short introduction and an optional budget and move-in date. Only signed-in Students can see roommate posts, and each post shows your name, photo and city. You can have one post per hostel. A post lasts 30 days, and editing it starts the 30 days again. A post that three different Students report is hidden automatically. We may review and remove any post.

**10.5 Your Content.** You are responsible for the Content you post. It must be lawful and accurate, and it must not infringe anyone’s rights. See also sections 12 and 16.

## 11. Alerts and notifications

**11.1 Service messages.** We send in-app notifications and emails about your Bookings (requests, confirmations, cancellations, refunds and completion), messages, reviews, Listing decisions, verification decisions and account security, such as verification codes and password resets. These messages are part of running your account.

**11.2 Optional emails.** You can switch off optional emails, such as price-drop alerts, in your profile or with the unsubscribe link in the email. We will still send the service messages described in section 11.1.

**11.3 Availability alerts.** A Student can set an alert for a Listing, or for a search, with dates and a number of Guests. When Seats become available for your whole Stay, we notify you in the app. An alert does not reserve anything. Availability can change quickly, and an alert ends when its check-in date begins. You can edit, pause or delete an alert at any time.

**11.4 Price alerts.** Where we offer them, a price alert emails you when a hostel’s price falls to the target you set. It relies on the price the Owner has entered.

**11.5 SMS.** If you add a phone number, we may send you SMS messages for account security, such as one-time verification codes. We do not use SMS for marketing.

**11.6 Delivery.** Notifications and emails can be delayed or can fail. Keep your contact details up to date, and check your Booking page or Owner workspace for the latest status.

## 12. Acceptable use

**12.1** You must not use the Service to:

- break the law or infringe anyone’s rights;
- give false or misleading information, or create fake Listings, reviews or Bookings;
- pretend to be another person or business;
- harass, threaten, abuse or discriminate against anyone, or post Content that is unlawful, hateful, obscene or defamatory;
- send spam, advertise, solicit, or collect other people’s personal information;
- reserve Seats you do not intend to pay for or use, in order to block them from other Students;
- arrange or take payment for a HostelLo Booking outside HostelLo (section 14.3);
- copy or scrape the Service, use bots, probe it for weaknesses, bypass its security or rate limits, overload it, or reverse engineer it; or
- access another person’s account, or upload viruses or other harmful code.

**12.2** Some of these acts may also be offences under Pakistani law, such as the Prevention of Electronic Crimes Act, 2016. We may report them to the authorities.

**12.3** If you break this section, we may remove Content, suspend or end your account, cancel Bookings and take the other steps described in sections 13 and 18.

## 13. Reporting and moderation

**13.1 Report a problem.** You can report a Listing, review, message, payment issue or safety concern through the Contact page at hostello.pk/contact, or by email to support@hostello.pk. Roommate posts also have their own Report option. We aim to review every report within 48 hours.

**13.2 What we may do.** After a report, or when we find a problem ourselves, we may remove or edit Content, reject or suspend a Listing, warn you, limit or suspend an account, cancel a Booking and refund it, hold a payout, or contact the authorities. We act at our discretion, reasonably and in line with these Terms. We may not be able to explain every decision, for example where it involves someone else’s privacy or an investigation.

**13.3 If you disagree.** If you think we got a decision wrong, write to support@hostello.pk and we will take another look.

**13.4 Rights complaints.** If you believe Content on the Service infringes your rights, email legal@hostello.pk with the details and a link to the Content. We will review it.

**13.5 No duty to monitor.** We do not have to monitor all Content, and we are not responsible for Content that Students, Owners and other users post.

## 14. Safety and dealing off HostelLo

**14.1 Check before you commit.** Read the Listing, the house rules, the Cancellation Policy and the reviews. Ask the Owner questions in messages. Visit the hostel if you can. A “Verified” badge (section 4.5) and student verification (section 15.4) are not guarantees about a hostel or a person.

**14.2 Meeting people.** If you arrange to meet an Owner or a potential roommate, meet in a public place first, tell someone you trust, and share only the personal information you need to. We do not run background checks on users. In an emergency, contact local emergency services. In Pakistan, the police emergency number is 15.

**14.3 Pay through HostelLo.** For the room rent of any Booking made on HostelLo, pay only through the HostelLo checkout. Do not pay by bank transfer, cash or mobile wallet to someone who asks you to “secure” a place or to skip the checkout. We cannot refund or help with payments made outside HostelLo. HostelLo will never ask for your password, your one-time codes or your card PIN.

**14.4 Extra charges.** Some Owners charge Students directly for things such as a security deposit, utilities, meals or laundry. An Owner must describe any such charge in the Listing before you book, may collect it only as described, and should give you a receipt. HostelLo does not collect, hold or guarantee these charges, and disputes about them are between the Student and the Owner.

**14.5 Owners.** Do not ask a Student to pay the room rent for a HostelLo Booking outside HostelLo, and do not use a Student’s contact details for anything other than that Booking.

## 15. Your information and privacy

**15.1 Privacy Policy.** Our Privacy Policy at hostello.pk/privacy explains what personal information we collect, how we use it and who we share it with. We handle your information as it describes and in line with the Pakistani laws that apply to us.

**15.2 What others can see.** On HostelLo:

- An Owner can see a Student’s name, email address, phone number (if the Student has added one) and Booking details once a Booking has been paid, so that the Owner can handle the Stay.
- Listings and Owner profiles can be seen by anyone who visits HostelLo.
- A roommate post shows the poster’s name, photo and city. A review shows the name on the reviewer’s account.
- Messages can be seen by the people in the conversation. We may also read messages when we need to, for example to look into a report, keep people safe or enforce these Terms.

**15.3 Use what you receive only as intended.** If you receive another person’s information through HostelLo, such as a Student’s phone number or an Owner’s name, use it only for the Booking, the Stay or the conversation it was shared for. Do not sell it, publish it, or use it to send marketing.

**15.4 Student verification.** A Student can ask us to verify their student status by uploading a student ID or enrolment document (JPEG, PNG, WebP or PDF, up to 4 MB). Only the HostelLo review team can view it, and we use it only to decide the request. We delete the document once we have approved or rejected the request. If nobody has reviewed a request within 60 days, it expires, we delete the document, and you can submit it again. Verification shows that we reviewed a document. It does not guarantee anything about the Student (section 14.1).

**15.5 Payment and bank details.** We do not store card details. Cards and other payment methods are handled by Safepay (section 17.1). We keep records of Bookings, payments, refunds and payouts. We use an Owner’s bank details only to send that Owner’s payouts.

**15.6 After you leave.** Section 18 explains what we delete and what we keep when an account is deleted.

## 16. Intellectual property

**16.1 Our rights.** The Service, including its design, software, text, graphics, logos and the HostelLo name, belongs to us or our licensors and is protected by law. We give you a limited, personal, non-exclusive, non-transferable and revocable permission to use the Service under these Terms. You must not copy, modify, distribute, sell or lease any part of it, or try to extract its source code, except where the law allows this despite the restriction.

**16.2 Your Content.** You keep ownership of the Content you post. By posting it on HostelLo, you give us a non-exclusive, worldwide, royalty-free licence to host, store, display, reproduce, resize and adapt it (for example by cropping a photo or making a thumbnail) in connection with running, promoting and improving the Service. This licence lasts while your Content is on the Service, and for a reasonable time afterwards while it is removed from our systems and backups.

**16.3 Your promises about Content.** You promise that you own your Content or have the right to post it, that it is accurate and lawful, and that it does not infringe anyone’s rights, including copyright and privacy. Owners must have the right to use every photo they upload, and must not upload photos of identifiable people without their permission.

**16.4 Feedback.** If you send us ideas or suggestions about the Service, we may use them without owing you anything.

**16.5 Infringement.** To report Content that you believe infringes your rights, follow section 13.4.

## 17. Third-party services

**17.1 Payments.** Payments are processed by Safepay, a third-party payment provider. When you pay, you use Safepay’s hosted checkout, and Safepay’s own terms and privacy policy also apply to that payment. We start the refunds described in section 7 through Safepay. How long your bank takes to post a refund is outside our control (section 7.7).

**17.2 Other providers.** We use other providers to run HostelLo, for example for sign-in (such as Google sign-in, where we offer it), email and SMS delivery, hosting, search, background jobs and error monitoring. They handle information on our behalf to provide those services, and some have their own terms. Our Privacy Policy gives more detail.

**17.3 Links.** The Service may link to websites or services that we do not run. We are not responsible for them, so check their terms and privacy practices before you use them.

## 18. Suspension, termination and deleting your account

**18.1 You can leave at any time.** You can stop using HostelLo whenever you like. You can also ask us to delete your account, from your account settings where that option is available, or by writing to privacy@hostello.pk. We may ask you to confirm that it is you.

**18.2 When we cannot delete yet.** We cannot delete an account while:

- there is a pending Booking, or a confirmed Stay that has not yet ended;
- an Owner has a payout or balance that is still waiting to be paid or cancelled;
- a refund is still being processed; or
- an Owner has a plan payment that is still pending.

Resolve these first, then ask again. If one of them comes up after you have asked, we pause the deletion until it is resolved. If that happens, write to privacy@hostello.pk and we will help.

**18.3 What happens when you delete.** Once you ask and nothing is blocking the deletion:

- we sign you out everywhere straight away, and you can no longer sign in;
- your Listings are taken off HostelLo;
- we then delete your profile and the other data linked to your account, such as the messages you sent, favourites, alerts, notifications, reviews, roommate posts, linked sign-in accounts and any verification document;
- we keep records of Bookings, payments, refunds, payouts and plans where we need them for transaction history, with your account details anonymised. A Listing that has Bookings is taken off HostelLo, but its record is kept with them; and
- if you have a Pro Plan, it ends and its fee is not refunded (section 8.8).

Deletion happens in stages, so it can take a little while to finish. Once you have asked, it cannot be undone.

**18.4 Our right to suspend or end your account.** We may warn you, limit or suspend your account, remove Content or Listings, cancel Bookings, or end your account, if:

- you break these Terms or the law;
- we reasonably suspect fraud, misuse or a security risk linked to your account;
- you give us false or misleading information; or
- a court, an authority or the law requires us to.

When we can, we will tell you why. You can ask us to look again (section 13.3).

**18.5 Bookings and money.** If we suspend or end an account, we may cancel its upcoming Bookings, and the Student is then refunded as section 7 describes. We may hold an Owner’s payouts while we look into a problem (section 13.2). What is properly due to an Owner is handled under section 9.

**18.6 After your account ends.** Anything in these Terms that is meant to continue after your account ends does so, including sections 6, 7, 9, 16 and 19 to 22.

**18.7 If we stop the Service.** We may change or stop parts of the Service. If we stop the Service altogether, we will give notice where we reasonably can and will complete the refunds and payouts that are due.

## 19. Disclaimers

**19.1 The Service.** HostelLo is provided “as is” and “as available”. We work to keep it running and accurate, but we do not promise that it will always be available, error-free or secure, or that every Listing, price, photo, review, availability figure or message is accurate and up to date.

**19.2 Hostels and users.** Stays are provided by Owners, not by HostelLo. We do not own, run, inspect or control hostels. We do not guarantee the quality, safety, legality, cleanliness, location or availability of any hostel, or that any Owner, Student or other user will behave as they should. A “Verified” badge is not a guarantee (section 4.5).

**19.3 Content.** Reviews, roommate posts, messages and other Content are the views of the people who post them. We do not endorse them.

**19.4 Your legal rights.** Nothing in these Terms removes a right you have under Pakistani consumer-protection or other law that cannot lawfully be excluded or limited by agreement.

## 20. Limitation of liability

**20.1 What nothing here limits.** Nothing in these Terms limits or excludes liability for death or personal injury caused by negligence, for fraud, or for anything else that cannot lawfully be limited or excluded, including your rights as a consumer under Pakistani law.

**20.2 What we are not liable for.** As far as the law allows, we are not liable for:

- indirect or consequential loss, or loss of profit, income, business, data or goodwill;
- anything an Owner, Student or other user does or fails to do, including the condition of a hostel and what happens during a Stay;
- the acts, failures or downtime of Safepay, your bank or another third party;
- events outside our reasonable control (section 23.9); or
- loss that you could have avoided by taking reasonable care, for example by paying outside HostelLo (section 14.3) or sharing your password.

**20.3 Cap.** As far as the law allows, our total liability to you for all claims connected with the Service is limited to the greater of the amount you paid through HostelLo in the 12 months before the claim arose and PKR 10,000. This cap does not reduce the refunds and payouts that we owe you under sections 7 and 9.

**20.4 Stay disputes.** A dispute about a Stay, such as its condition, safety or the Owner’s conduct, is between the Student and the Owner. Our responsibility for money in that situation is limited to what section 7 says.

## 21. Indemnity

**21.1 Your responsibility.** You will reimburse us for losses and reasonable costs, including reasonable legal fees, that we suffer because of a claim by a third party that arises from your breach of these Terms or the law, your Content, or your misuse of the Service.

**21.2 Owners.** An Owner will also reimburse us for losses and reasonable costs, including reasonable legal fees, that we suffer because of a claim by a third party that arises from the Owner’s hostel, Listings or Stays, including the safety of the premises and compliance with the law.

**21.3 Limits.** Sections 21.1 and 21.2 do not apply to the extent that a claim is caused by our own fraud or negligence, and they do not limit your rights as a consumer under Pakistani law.

**21.4 Process.** We will tell you promptly about a claim and give you reasonable help in dealing with it. You will not settle a claim in a way that puts an obligation on us without our written agreement.

## 22. Governing law and disputes

**22.1 Governing law.** These Terms, and any dispute about them or the Service, are governed by the laws of Pakistan.

**22.2 Talk to us first.** If you have a complaint or a dispute, write to support@hostello.pk first and give us a reasonable chance to put it right. Around 30 days is reasonable. This does not stop either of us from asking a court for urgent relief to prevent harm.

**22.3 Courts.** If we cannot settle a dispute, the competent courts of Pakistan can decide it.

**22.4 Your consumer rights.** Nothing in this section limits your right to make a complaint, bring a claim or use any forum that Pakistani consumer-protection law gives you. These Terms do not require you to go to arbitration.

## 23. Changes and general terms

**23.1 Changes to these Terms.** We may update these Terms, for example when the Service, the law or our practices change. We will post the new version here with a new “last updated” date. If a change is material, we will give you at least 14 days’ notice where we reasonably can, by email or in the app. If you do not agree with a change, stop using the Service, and you can delete your account (section 18). If you keep using the Service after a change takes effect, you accept the new Terms.

**23.2 Existing Bookings.** A change does not alter the price, dates or Cancellation Policy of a Booking that you have already made.

**23.3 Whole agreement.** These Terms, the Privacy Policy and the Cancellation Policy that applies to your Booking are the whole agreement between you and us about the Service.

**23.4 If part of these Terms cannot be enforced.** If a court decides that part of these Terms cannot be enforced, the rest stays in force.

**23.5 No waiver.** If we do not enforce a right straight away, we have not given it up.

**23.6 Transfers.** You may not transfer your account or your rights under these Terms to anyone else. We may transfer ours to a successor to the HostelLo business, as long as that does not reduce your rights.

**23.7 Notices.** We may give you notices by email to the address on your account, by a message in the app, or by posting on the Service. To contact us, see section 24.

**23.8 Other people.** No one other than you and us has rights under these Terms.

**23.9 Events outside our control.** We are not liable for a delay or failure caused by something beyond our reasonable control, such as a natural disaster, a power, internet or telecom failure, a strike, a government action, or a failure of a payment provider.

**23.10 Language.** These Terms are written in English. If we provide a translation, the English version prevails.

## 24. Contact us

| For | Contact |
| --- | --- |
| Help with Bookings, payments, reports and complaints | support@hostello.pk, or the Contact page at hostello.pk/contact |
| Legal notices and rights complaints | legal@hostello.pk |
| Privacy questions | privacy@hostello.pk |

We reply by email.
`,
};
