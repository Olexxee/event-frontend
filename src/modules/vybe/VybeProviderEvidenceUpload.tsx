import { useState } from "react";
import { ApiError } from "../../shared/api/api-client";
import {
  uploadVybeProviderEvidenceFile,
  type VybeProviderEvidenceInput
} from "./vybe-provider.api";

export type UploadedProviderEvidence = VybeProviderEvidenceInput & {
  fileName: string;
};

export function VybeProviderEvidenceUpload({
  accessToken,
  organizationId,
  onChange
}: {
  accessToken: string;
  organizationId: string;
  onChange: (evidence: UploadedProviderEvidence[]) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [evidenceType, setEvidenceType] = useState("");
  const [requirementReason, setRequirementReason] = useState("");
  const [uploaded, setUploaded] = useState<UploadedProviderEvidence[]>([]);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  async function upload() {
    if (!file) {
      setError("Choose a PDF, JPEG or PNG file.");
      return;
    }
    if (!evidenceType.trim() || evidenceType.trim().length < 2) {
      setError("Enter an evidence type.");
      return;
    }
    if (requirementReason.trim().length < 10) {
      setError("Explain what this document demonstrates in at least 10 characters.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Evidence files must not exceed 10 MiB.");
      return;
    }
    const extensionAllowed = /\.(pdf|jpe?g|png)$/i.test(file.name);
    const mimeAllowed = ["", "application/pdf", "image/jpeg", "image/png", "application/octet-stream"].includes(file.type);
    if (!extensionAllowed || !mimeAllowed) {
      setError("Only PDF, JPEG and PNG evidence files are accepted.");
      return;
    }

    setPending(true);
    setProgress(0);
    setError("");
    try {
      const asset = await uploadVybeProviderEvidenceFile(
        accessToken,
        organizationId,
        file,
        setProgress
      );
      const item: UploadedProviderEvidence = {
        mediaAssetId: asset.id,
        evidenceType: evidenceType.trim(),
        requirementReason: requirementReason.trim(),
        fileName: file.name
      };
      setUploaded((current) => {
        const next = [...current, item];
        onChange(next);
        return next;
      });
      setFile(null);
      setEvidenceType("");
      setRequirementReason("");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Evidence upload failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  function remove(mediaAssetId: string) {
    setUploaded((current) => {
      const next = current.filter((item) => item.mediaAssetId !== mediaAssetId);
      onChange(next);
      return next;
    });
  }

  return (
    <section className="vybe-provider-evidence-upload" aria-label="Private provider evidence">
      <div>
        <strong>Supporting documents</strong>
        <p>Upload only documents relevant to this application or information request. Files are private and scanned before storage.</p>
      </div>
      <div className="vybe-provider-evidence-fields">
        <label className="vybe-provider-field">
          Evidence type
          <input value={evidenceType} onChange={(event) => setEvidenceType(event.target.value)} maxLength={100} placeholder="Business registration" />
        </label>
        <label className="vybe-provider-field">
          What does it demonstrate?
          <input value={requirementReason} onChange={(event) => setRequirementReason(event.target.value)} minLength={10} maxLength={1000} placeholder="Shows the organization's authority to operate" />
        </label>
        <label className="vybe-provider-field">
          Document (PDF, JPEG or PNG · max 10 MiB)
          <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        </label>
        <button type="button" className="button-secondary" onClick={() => void upload()} disabled={pending || uploaded.length >= 10}>
          {pending ? `Uploading ${progress}%…` : "Upload private document"}
        </button>
      </div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {uploaded.length > 0 && (
        <ul className="vybe-provider-evidence-list">
          {uploaded.map((item) => (
            <li key={item.mediaAssetId}>
              <strong>{item.evidenceType}</strong>
              <span>Uploaded · awaiting application submission</span>
              <small>{item.fileName} — {item.requirementReason}</small>
              <button type="button" className="button-secondary" onClick={() => remove(item.mediaAssetId)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
