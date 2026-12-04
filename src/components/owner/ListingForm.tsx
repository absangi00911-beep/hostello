"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CANCELLATION_POLICY_DETAILS } from "@/lib/cancellation-policy";
import {
  AMENITY_OPTIONS,
  CANCELLATION_POLICIES,
  CITY_OPTIONS,
  LISTING_LIMITS,
  buildListingPayload,
  emptyListingForm,
  listingToFormValues,
  readServerFieldErrors,
  validateListingForm,
  type ListingFormErrors,
  type ListingFormValues,
  type StoredListing,
} from "./listing-form";
import {
  Field,
  FormSection,
  controlProps,
  fieldClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "./ListingFormFields";
import { ListingPhotosField } from "./ListingPhotosField";
import { ListingRoomsEditor } from "./ListingRoomsEditor";

const GENDER_OPTIONS = [
  { value: "MALE", label: "Boys" },
  { value: "FEMALE", label: "Girls" },
  { value: "MIXED", label: "Mixed" },
] as const;

const AMENITY_CATEGORIES: ReadonlyArray<{
  id: (typeof AMENITY_OPTIONS)[number]["category"];
  label: string;
}> = [
  { id: "connectivity", label: "Connectivity" },
  { id: "meals", label: "Meals" },
  { id: "facilities", label: "Facilities" },
  { id: "safety", label: "Safety" },
  { id: "comfort", label: "Comfort" },
];

/** A radio or checkbox drawn as a tappable chip: the whole 44px label toggles it. */
const choiceClassName =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 text-body text-ink has-[:checked]:border-brand has-[:checked]:bg-brand-soft";
const choiceInputClassName = "size-5 shrink-0 accent-brand";

function readErrorMessage(payload: unknown, fallback: string): string {
  return typeof payload === "object" &&
    payload !== null &&
    typeof (payload as { error?: unknown }).error === "string"
    ? (payload as { error: string }).error
    : fallback;
}

export function ListingSubmitted({
  onAddAnother,
  updated = false,
}: {
  onAddAnother?: () => void;
  updated?: boolean;
}) {
  return (
    <div
      className="mx-auto grid max-w-xl gap-4 rounded-xl border border-line bg-surface p-6 text-center sm:p-10"
      role="status"
    >
      <span
        aria-hidden="true"
        className="mx-auto grid size-12 place-items-center rounded-full bg-brand-soft text-brand-dark"
      >
        <svg fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" viewBox="0 0 24 24" width="24">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h2 className="m-0 text-headline font-bold tracking-[-0.02em] text-ink">
        {updated ? "Changes saved and submitted for review" : "Listing submitted for review"}
      </h2>
      <p className="m-0 text-body text-muted">
        {updated
          ? "Your listing is pending review again and isn't visible to students until it is approved. We'll notify you once it has been reviewed."
          : "Your listing is pending review and isn't visible to students yet. We'll notify you once it has been reviewed."}
      </p>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Link className={primaryButtonClassName} href="/owner">
          Back to dashboard
        </Link>
        {onAddAnother ? (
          <button
            className={`${secondaryButtonClassName} min-h-12`}
            onClick={onAddAnother}
            type="button"
          >
            Add another listing
          </button>
        ) : null}
      </div>
    </div>
  );
}

export interface ListingFormProps {
  /** Present when editing: the stored listing and its id. Absent when creating. */
  existing?: { id: string; listing: StoredListing };
}

const SECTIONS = [
  ["Basics", "listing-basics"],
  ["Rooms", "listing-rooms"],
  ["Amenities", "listing-amenities"],
  ["Photos", "listing-photos"],
  ["Stay", "listing-stay"],
  ["Cancellation", "listing-cancellation"],
] as const;

/** Light-touch progress hints for the section index. Real validation still happens on submit. */
function sectionIsFilled(id: string, v: ListingFormValues): boolean {
  switch (id) {
    case "listing-basics":
      return Boolean(v.name.trim() && v.description.trim() && v.gender && v.city && v.address.trim());
    case "listing-rooms":
      return v.rooms.length > 0 && v.rooms.every((r) => r.name.trim() && r.pricePerMonth.trim() && r.capacity.trim());
    case "listing-amenities":
      return v.amenities.length > 0;
    case "listing-photos":
      return v.images.length > 0;
    case "listing-stay":
      return Boolean(v.minStay.trim());
    case "listing-cancellation":
      return Boolean(v.cancellationPolicy);
    default:
      return false;
  }
}

export function ListingForm({ existing }: ListingFormProps = {}) {
  const isEdit = existing !== undefined;
  const [values, setValues] = useState<ListingFormValues>(() =>
    existing ? listingToFormValues(existing.listing) : emptyListingForm(),
  );
  const [errors, setErrors] = useState<ListingFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverDetails, setServerDetails] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [summaryVersion, setSummaryVersion] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (summaryVersion > 0) summaryRef.current?.focus();
  }, [summaryVersion]);

  function set<K extends keyof ListingFormValues>(key: K, value: ListingFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function toggleAmenity(id: string) {
    setValues((current) => ({
      ...current,
      amenities: current.amenities.includes(id)
        ? current.amenities.filter((entry) => entry !== id)
        : [...current.amenities, id],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    setServerDetails([]);

    const found = validateListingForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setSummaryVersion((version) => version + 1);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(
        existing ? `/api/hostels/${encodeURIComponent(existing.id)}` : "/api/hostels",
        {
          method: existing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildListingPayload(values)),
        },
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setServerError(
          readErrorMessage(
            payload,
            isEdit
              ? "We couldn't save your changes. Please try again."
              : "We couldn't submit your listing. Please try again.",
          ),
        );
        setServerDetails(readServerFieldErrors(payload));
        setSummaryVersion((version) => version + 1);
        return;
      }
      setSubmitted(true);
    } catch {
      setServerError(
        isEdit
          ? "We couldn't save your changes. Please try again."
          : "We couldn't submit your listing. Please try again.",
      );
      setSummaryVersion((version) => version + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted && isEdit) {
    return <ListingSubmitted updated />;
  }

  if (submitted) {
    return (
      <ListingSubmitted
        onAddAnother={() => {
          setValues(emptyListingForm());
          setErrors({});
          setSubmitted(false);
        }}
      />
    );
  }

  const errorMessages = Object.values(errors);
  const hasSummary = errorMessages.length > 0 || serverError !== null;

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-8"
      noValidate
      onSubmit={handleSubmit}
    >
      <nav
        aria-label="Listing form sections"
        className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:px-0 lg:sticky lg:top-24 lg:order-2 lg:mx-0 lg:grid lg:gap-1 lg:overflow-visible lg:rounded-xl lg:border lg:border-line lg:bg-surface lg:p-2 [&::-webkit-scrollbar]:hidden"
      >
        <p className="m-0 hidden px-3 pb-1 pt-2 text-meta font-semibold uppercase tracking-[0.08em] text-muted lg:block">
          On this page
        </p>
        {SECTIONS.map(([label, id]) => {
          const filled = sectionIsFilled(id, values);
          return (
            <a
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-label font-semibold text-ink no-underline hover:bg-surface-muted focus-visible:outline-offset-[-2px]! lg:rounded-lg lg:border-0 lg:bg-transparent"
              href={`#${id}`}
              key={id}
            >
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 rounded-full ${filled ? "bg-brand" : "bg-line-strong"}`}
              />
              {label}
              {filled ? <span className="sr-only"> (filled in)</span> : null}
            </a>
          );
        })}
      </nav>
      <div className="grid min-w-0 gap-4 md:gap-5 lg:order-1">
      {hasSummary ? (
        <div
          className="rounded-xl border border-danger bg-surface p-4 text-label text-danger outline-none"
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
        >
          <p className="m-0 font-semibold">
            {serverError ??
              (isEdit
                ? "Please fix the following before saving:"
                : "Please fix the following before submitting:")}
          </p>
          {serverDetails.length > 0 ? (
            <ul className="mb-0 mt-2 pl-5">
              {serverDetails.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          ) : null}
          {!serverError ? (
            <ul className="mb-0 mt-2 pl-5">
              {errorMessages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <FormSection id="listing-basics" title="Basics">
        <Field error={errors.name} id="listing-name" label="Hostel name">
          <input
            {...controlProps("listing-name", errors.name)}
            className={fieldClassName}
            maxLength={LISTING_LIMITS.nameMax}
            onChange={(event) => set("name", event.currentTarget.value)}
            type="text"
            value={values.name}
          />
        </Field>
        <Field
          error={errors.description}
          hint={`At least ${LISTING_LIMITS.descriptionMin} characters. Describe the building, surroundings and what students can expect.`}
          id="listing-description"
          label="Description"
        >
          <textarea
            {...controlProps(
              "listing-description",
              errors.description,
              `At least ${LISTING_LIMITS.descriptionMin} characters. Describe the building, surroundings and what students can expect.`,
            )}
            className={`${fieldClassName} min-h-[140px] resize-y`}
            maxLength={LISTING_LIMITS.descriptionMax}
            onChange={(event) => set("description", event.currentTarget.value)}
            value={values.description}
          />
        </Field>
        <fieldset className="m-0 grid gap-2 border-0 p-0" aria-describedby={errors.gender ? "listing-gender-error" : undefined}>
          <legend className="mb-1 p-0 text-label font-semibold text-ink">
            Who is it for?
          </legend>
          <div className="flex flex-wrap gap-2">
            {GENDER_OPTIONS.map(({ value, label }) => (
              <label className={choiceClassName} key={value}>
                <input
                  className={choiceInputClassName}
                  checked={values.gender === value}
                  name="gender"
                  onChange={() => set("gender", value)}
                  type="radio"
                  value={value}
                />
                {label}
              </label>
            ))}
          </div>
          {errors.gender ? (
            <p className="m-0 text-label text-danger" id="listing-gender-error">
              {errors.gender}
            </p>
          ) : null}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field error={errors.city} id="listing-city" label="City">
            <select
              {...controlProps("listing-city", errors.city)}
              className={fieldClassName}
              onChange={(event) => set("city", event.currentTarget.value)}
              value={values.city}
            >
              <option value="">Select a city</option>
              {CITY_OPTIONS.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </Field>
          <Field id="listing-area" label="Area (optional)">
            <input
              {...controlProps("listing-area")}
              className={fieldClassName}
              onChange={(event) => set("area", event.currentTarget.value)}
              type="text"
              value={values.area}
            />
          </Field>
        </div>
        <Field error={errors.address} id="listing-address" label="Full address">
          <input
            {...controlProps("listing-address", errors.address)}
            autoComplete="street-address"
            className={fieldClassName}
            onChange={(event) => set("address", event.currentTarget.value)}
            type="text"
            value={values.address}
          />
        </Field>
      </FormSection>

      <FormSection
        description="Add each kind of room students can book. The listing price shown to students is your lowest room price."
        id="listing-rooms"
        title="Rooms"
      >
        <ListingRoomsEditor
          errors={errors}
          onChange={(rooms) => set("rooms", rooms)}
          rooms={values.rooms}
        />
      </FormSection>

      <FormSection id="listing-amenities" title="Amenities">
        <fieldset
          aria-describedby={errors.amenities ? "listing-amenities-error" : undefined}
          className="m-0 grid gap-4 border-0 p-0"
        >
          <legend className="sr-only">Amenities</legend>
          {AMENITY_CATEGORIES.map((category) => (
            <div className="grid gap-2" key={category.id}>
              <p className="m-0 text-label font-semibold uppercase tracking-wide text-muted">
                {category.label}
              </p>
              <div className="flex flex-wrap gap-2">
                {AMENITY_OPTIONS.filter((amenity) => amenity.category === category.id).map(
                  (amenity) => (
                    <label className={choiceClassName} key={amenity.id}>
                      <input
                        className={choiceInputClassName}
                        checked={values.amenities.includes(amenity.id)}
                        onChange={() => toggleAmenity(amenity.id)}
                        type="checkbox"
                        value={amenity.id}
                      />
                      {amenity.label}
                    </label>
                  ),
                )}
              </div>
            </div>
          ))}
          {errors.amenities ? (
            <p className="m-0 text-label text-danger" id="listing-amenities-error">
              {errors.amenities}
            </p>
          ) : null}
        </fieldset>
      </FormSection>

      <FormSection
        description="Photos help students decide. The first photo is used as the cover."
        id="listing-photos"
        title="Photos"
      >
        <ListingPhotosField
          error={errors.images}
          images={values.images}
          onChange={(images) => set("images", images)}
        />
      </FormSection>

      <FormSection id="listing-stay" title="Stay length and house rules">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field error={errors.minStay} id="listing-min-stay" label="Minimum stay (months)">
            <input
              {...controlProps("listing-min-stay", errors.minStay)}
              className={fieldClassName}
              inputMode="numeric"
              onChange={(event) => set("minStay", event.currentTarget.value)}
              type="text"
              value={values.minStay}
            />
          </Field>
          <Field
            error={errors.maxStay}
            id="listing-max-stay"
            label="Maximum stay (months, optional)"
          >
            <input
              {...controlProps("listing-max-stay", errors.maxStay)}
              className={fieldClassName}
              inputMode="numeric"
              onChange={(event) => set("maxStay", event.currentTarget.value)}
              type="text"
              value={values.maxStay}
            />
          </Field>
        </div>
        <Field
          error={errors.rules}
          hint="One rule per line, e.g. No smoking indoors"
          id="listing-rules"
          label="House rules (optional)"
        >
          <textarea
            {...controlProps("listing-rules", errors.rules, "One rule per line, e.g. No smoking indoors")}
            className={`${fieldClassName} min-h-[100px] resize-y`}
            onChange={(event) => set("rules", event.currentTarget.value)}
            value={values.rules}
          />
        </Field>
      </FormSection>

      <FormSection
        description="Students see these terms before they book, and refunds follow them."
        id="listing-cancellation"
        title="Cancellation policy"
      >
        <fieldset
          aria-describedby={errors.cancellationPolicy ? "listing-policy-error" : undefined}
          className="m-0 grid gap-3 border-0 p-0"
        >
          <legend className="sr-only">Cancellation policy</legend>
          {CANCELLATION_POLICIES.map((policy) => {
            const details = CANCELLATION_POLICY_DETAILS[policy];
            return (
              <label
                className="flex cursor-pointer gap-3 rounded-xl border border-line p-4 has-[:checked]:border-brand has-[:checked]:bg-brand-soft"
                key={policy}
              >
                <input
                  checked={values.cancellationPolicy === policy}
                  className={`mt-0.5 ${choiceInputClassName}`}
                  name="cancellationPolicy"
                  onChange={() => set("cancellationPolicy", policy)}
                  type="radio"
                  value={policy}
                />
                <span className="grid gap-1 text-label text-muted">
                  <span className="text-body font-semibold text-ink">{details.label}</span>
                  <span>{details.fullRefund}</span>
                  <span>{details.partialRefund}</span>
                  <span>{details.noRefund}</span>
                </span>
              </label>
            );
          })}
          {errors.cancellationPolicy ? (
            <p className="m-0 text-label text-danger" id="listing-policy-error">
              {errors.cancellationPolicy}
            </p>
          ) : null}
        </fieldset>
      </FormSection>

      <div className="sticky-form-actions sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:static md:mx-0 md:rounded-xl md:border md:bg-surface md:p-4 lg:sticky lg:bottom-4">
        <button className={`${primaryButtonClassName} flex-1 sm:flex-none`} disabled={isSubmitting} type="submit">
          {isSubmitting
            ? isEdit
              ? "Saving…"
              : "Submitting…"
            : isEdit
              ? "Save and submit for review"
              : "Submit for review"}
        </button>
        <Link className="inline-flex min-h-11 items-center px-2 text-label font-semibold text-brand-dark no-underline hover:underline" href="/owner">
          Cancel
        </Link>
      </div>
      <p className="m-0 text-label text-muted">
        {isEdit
          ? "Saving changes sends the listing back to review. It stays hidden from students until it is approved again."
          : "New listings are reviewed before they become visible to students."}
      </p>
      </div>
    </form>
  );
}
