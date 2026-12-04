"use client";

import { AuthNotice } from "@/components/auth/AuthNotice";
import { useState, type FormEvent, useEffect, useRef } from "react";
import {
  Field,
  FormSection,
  controlProps,
  fieldClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "./ListingFormFields";
import {
  BANK_LIMITS,
  maskAccountNumber,
  parseSavedBankDetails,
  readEarningsError,
  validateBankDetailFields,
  type BankDetailFieldErrors,
  type BankDetails,
} from "./ownerEarnings";
import { LoadingLabel } from "@/components/ui/LoadingLabel";

const emptyDetails: BankDetails = {
  bankAccountTitle: "",
  bankAccountNumber: "",
  bankName: "",
};

export function BankDetailsCard({
  details,
  onSaved,
}: {
  details: BankDetails | null;
  onSaved: (details: BankDetails) => void;
}) {
  const [editing, setEditing] = useState(false);
  // The account number is never prefilled: the full number stays off screen.
  const [values, setValues] = useState<BankDetails>(emptyDetails);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<BankDetailFieldErrors>({});
  const [saved, setSaved] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const restoreEditFocus = useRef(false);

  // Editing swaps the "Edit" button for a form, so focus goes to the first field, and back to
  // the button if the owner cancels.
  useEffect(() => {
    if (editing) {
      formRef.current?.querySelector("input")?.focus();
    } else if (restoreEditFocus.current) {
      restoreEditFocus.current = false;
      editButtonRef.current?.focus();
    }
  }, [editing]);
  const [isSaving, setIsSaving] = useState(false);

  function startEditing() {
    setValues({
      bankAccountTitle: details?.bankAccountTitle ?? "",
      bankAccountNumber: "",
      bankName: details?.bankName ?? "",
    });
    setError(null);
    setSaved(false);
    setFieldErrors({});
    setEditing(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateBankDetailFields(values);
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setError(null);
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      const response = await fetch("/api/owner/earnings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankAccountTitle: values.bankAccountTitle.trim(),
          bankAccountNumber: values.bankAccountNumber.trim(),
          bankName: values.bankName.trim(),
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      const next = response.ok ? parseSavedBankDetails(payload) : null;
      if (!next) {
        setError(
          readEarningsError(
            payload,
            "We couldn't save your bank details. Please try again.",
          ),
        );
        return;
      }
      onSaved(next);
      setEditing(false);
      setSaved(true);
    } catch {
      setError("We couldn't save your bank details. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <FormSection
      description="Payouts are sent to this account."
      title="Bank details"
    >
      {saved ? (
        <AuthNotice focusOnMount tone="success">
          Bank details saved.
        </AuthNotice>
      ) : null}

      {editing ? (
        <form className="grid gap-5" noValidate onSubmit={handleSubmit} ref={formRef}>
          {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
          <Field
            error={fieldErrors.bankName}
            id="bank-name"
            label="Bank name"
          >
            <input
              {...controlProps("bank-name", fieldErrors.bankName)}
              autoComplete="off"
              className={fieldClassName}
              maxLength={BANK_LIMITS.bankName}
              onChange={(event) => {
                setValues({ ...values, bankName: event.currentTarget.value });
                setFieldErrors((current) => ({ ...current, bankName: undefined }));
              }}
              type="text"
              value={values.bankName}
            />
          </Field>
          <Field
            error={fieldErrors.bankAccountTitle}
            id="bank-title"
            label="Account title"
          >
            <input
              {...controlProps("bank-title", fieldErrors.bankAccountTitle)}
              autoComplete="off"
              className={fieldClassName}
              maxLength={BANK_LIMITS.bankAccountTitle}
              onChange={(event) => {
                setValues({ ...values, bankAccountTitle: event.currentTarget.value });
                setFieldErrors((current) => ({ ...current, bankAccountTitle: undefined }));
              }}
              type="text"
              value={values.bankAccountTitle}
            />
          </Field>
          <Field
            error={fieldErrors.bankAccountNumber}
            hint={
              details
                ? "Enter the full number again to change it. Your current number isn't shown."
                : "Account number or IBAN."
            }
            id="bank-number"
            label="Account number or IBAN"
          >
            <input
              {...controlProps(
                "bank-number",
                fieldErrors.bankAccountNumber,
                details
                  ? "Enter the full number again to change it. Your current number isn't shown."
                  : "Account number or IBAN.",
              )}
              autoComplete="off"
              className={`${fieldClassName} font-mono tracking-[0.02em]`}
              inputMode="text"
              spellCheck={false}
              autoCapitalize="characters"
              maxLength={BANK_LIMITS.bankAccountNumber}
              onChange={(event) => {
                setValues({ ...values, bankAccountNumber: event.currentTarget.value });
                setFieldErrors((current) => ({ ...current, bankAccountNumber: undefined }));
              }}
              type="text"
              value={values.bankAccountNumber}
            />
          </Field>
          <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row-reverse sm:justify-start">
            <button className={primaryButtonClassName} disabled={isSaving} type="submit">
              <LoadingLabel loading={isSaving} loadingText="Saving…">Save bank details</LoadingLabel>
            </button>
            <button
              className={secondaryButtonClassName}
              disabled={isSaving}
              onClick={() => {
                restoreEditFocus.current = true;
                setEditing(false);
              }}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : details ? (
        <div className="grid gap-4">
          <dl className="m-0 grid overflow-hidden rounded-xl border border-line bg-canvas text-body [&>div]:grid [&>div]:gap-0.5 [&>div]:px-4 [&>div]:py-3 [&>div+div]:border-t [&>div+div]:border-line">
            <div>
              <dt className="text-meta font-medium text-muted">Bank</dt>
              <dd className="m-0 break-words font-semibold text-ink">{details.bankName}</dd>
            </div>
            <div>
              <dt className="text-meta font-medium text-muted">Account title</dt>
              <dd className="m-0 break-words font-semibold text-ink">{details.bankAccountTitle}</dd>
            </div>
            <div>
              <dt className="text-meta font-medium text-muted">Account</dt>
              <dd className="m-0 break-all font-mono font-semibold tabular-nums text-ink">
                {maskAccountNumber(details.bankAccountNumber)}
              </dd>
            </div>
          </dl>
          <button
            className={`${secondaryButtonClassName} w-full`}
            onClick={startEditing}
            ref={editButtonRef}
            type="button"
          >
            Change bank details
          </button>
        </div>
      ) : (
        <div className="grid gap-4 rounded-xl border border-dashed border-line-strong bg-canvas p-4 text-center sm:p-5">
          <p className="m-0 text-body text-ink">
            You haven&apos;t added bank details yet. Add them so we can send
            your payouts.
          </p>
          <button
            className={`${primaryButtonClassName} w-full`}
            onClick={startEditing}
            ref={editButtonRef}
            type="button"
          >
            Add bank details
          </button>
        </div>
      )}
    </FormSection>
  );
}
