import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ApiError } from "../../shared/api/api-client";
import {
  submitAdditionalVybeProviderEvidence,
  type VybeProviderEvidenceInput
} from "./vybe-provider.api";
import {
  VybeProviderEvidenceUpload,
  type UploadedProviderEvidence
} from "./VybeProviderEvidenceUpload";

export function VybeAdditionalEvidencePanel({
  accessToken,
  organizationId,
  applicationId
}: {
  accessToken: string;
  organizationId: string;
  applicationId: string;
}) {
  const queryClient = useQueryClient();
  const [evidence, setEvidence] = useState<UploadedProviderEvidence[]>([]);
  const [notice, setNotice] = useState("");
  const [uploadSession, setUploadSession] = useState(0);
  const mutation = useMutation({
    mutationFn: (items: VybeProviderEvidenceInput[]) =>
      submitAdditionalVybeProviderEvidence(accessToken, applicationId, items),
    onSuccess: async () => {
      setEvidence([]);
      setUploadSession((current) => current + 1);
      setNotice("Additional evidence was submitted for review.");
      await queryClient.invalidateQueries({
        queryKey: ["vybe-provider-applications", organizationId]
      });
    }
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    mutation.mutate(evidence.map(({ fileName: _fileName, ...item }) => item));
  }

  return (
    <form className="vybe-provider-additional-evidence" onSubmit={submit}>
      <p className="vybe-provider-inline-note">The review team requested more information. Upload the requested documents below.</p>
      <VybeProviderEvidenceUpload
        key={uploadSession}
        accessToken={accessToken}
        organizationId={organizationId}
        onChange={setEvidence}
      />
      {mutation.isError && (
        <p className="auth-error" role="alert">
          {mutation.error instanceof ApiError ? mutation.error.message : "Additional evidence could not be submitted."}
        </p>
      )}
      {notice && <p className="vybe-provider-notice" role="status">{notice}</p>}
      <button type="submit" disabled={mutation.isPending || evidence.length === 0}>
        {mutation.isPending ? "Submitting evidence…" : "Submit requested evidence"}
      </button>
    </form>
  );
}
