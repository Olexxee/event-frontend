# Vybe Provider Entity category applications

## Scope

This workspace is separate from the legacy Organization-owned provider application flow. It is available from the standalone Provider Entity workspace at:

`/vybe/provider/:providerEntityId/applications`

## Application submission

- The provider selects two or three distinct categories in one grouped submission.
- Each category has its own service description, supply-authority statement, and operating location.
- The backend supports one to three categories; the frontend applies the product rule of two to three categories for this workflow.
- The provider must separately confirm supply authority and accept the displayed, versioned provider application terms.
- The UI submits the actual checkbox values; the request is not allowed to claim either attestation merely because the form was submitted.
- The currently supported API contract accepts boolean attestations only. It does not persist the accepted terms version or acceptance timestamp; durable, version-specific consent auditing requires a backend contract and storage change before treating this as a complete legal acceptance record.
- The backend creates one application per selected category and returns a shared `applicationGroupId`.
- Submitting the first group changes a DRAFT Provider Entity to SUBMITTED. Further applications may be submitted while the entity is SUBMITTED or ACTIVE, subject to backend category and approval constraints.

## Verification Materials

- Optional category-specific Verification Materials are uploaded through `POST /media/verification-materials/upload`.
- Upload metadata includes the Provider Entity's `profile.id`; the server resolves the authenticated owner.
- Accepted file types are PDF, JPEG and PNG, with a 10 MiB maximum.
- Upload must finish with `status=ACTIVE` and `scanStatus=CLEAN` before its asset ID is attached to a category application.
- The UI preserves an uploaded asset ID if application submission needs to be retried. It does not reuse the same asset across categories or applications.
- Files are not portfolio media and are not publicly displayed.

## Application status and responses

- The provider can view category applications, service locations, submitted Verification Materials and review notes.
- Statuses remain distinct from Provider Entity status: SUBMITTED, UNDER_REVIEW, NEEDS_INFORMATION, APPROVED and REJECTED (and any additional backend enum values).
- A provider can respond only while an application is NEEDS_INFORMATION. The backend validates the 20–3000 character response and returns the application to SUBMITTED.
- Review decisions remain reviewer-controlled; the client cannot approve or change an application status.

## Privacy and compatibility

- Do not request personal identity documents, residential address, date of birth, biometrics or personal financial information as default onboarding inputs.
- Do not use Verification Materials as public showcase content.
- The existing Organizer Organization provider workflow is unchanged.
- Subscription or payment state must never be treated as proof of provider verification or approval.
