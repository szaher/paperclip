import { useState } from "react";
import { usePluginAction } from "@paperclipai/plugin-sdk/ui";

const TYPES = ["markdown", "notebook", "code", "pdf", "image", "csv", "json", "yaml", "helm", "binary"];

interface Rules {
  includeTypes: string[];
  excludeTags: string[];
  includeTags: string[];
  visibilityScope: string;
  maxArtifacts: number;
  maxTotalBytes: number;
  overrideAgentDefaults?: boolean;
}

interface Props {
  scope: "agent" | "issue";
  scopeId: string;
  rules: Rules;
  onSaved: () => void;
}

export function ContextRulesEditor({ scope, scopeId, rules, onSaved }: Props) {
  const [draft, setDraft] = useState<Rules>({ ...rules });
  const [tagInput, setTagInput] = useState("");
  const saveAction = usePluginAction(scope === "agent" ? "context-rules.setAgent" : "context-rules.setIssue");

  async function handleSave() {
    const params = scope === "agent"
      ? { agentId: scopeId, rules: draft }
      : { issueId: scopeId, rules: draft };
    await saveAction(params);
    onSaved();
  }

  function toggleType(type: string) {
    const current = draft.includeTypes;
    setDraft({
      ...draft,
      includeTypes: current.includes(type)
        ? current.filter((t) => t !== type)
        : [...current, type],
    });
  }

  function addTag(tag: string) {
    if (tag && !draft.includeTags.includes(tag)) {
      setDraft({ ...draft, includeTags: [...draft.includeTags, tag] });
    }
    setTagInput("");
  }

  return (
    <div style={{ padding: "12px", border: "1px solid #333", borderRadius: "6px" }}>
      <div style={{ fontSize: "14px", fontWeight: 600, color: "#ccc", marginBottom: "12px" }}>
        Context Injection Rules ({scope})
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div style={{ fontSize: "12px", color: "#888", marginBottom: "4px" }}>Include types:</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
          {TYPES.map((t) => (
            <label key={t} style={{ fontSize: "12px", color: draft.includeTypes.includes(t) ? "#818cf8" : "#666", cursor: "pointer" }}>
              <input type="checkbox" checked={draft.includeTypes.includes(t)} onChange={() => toggleType(t)} style={{ marginRight: "2px" }} />
              {t}
            </label>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div style={{ fontSize: "12px", color: "#888", marginBottom: "4px" }}>Include tags:</div>
        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginBottom: "4px" }}>
          {draft.includeTags.map((tag) => (
            <span key={tag} style={{ fontSize: "11px", padding: "1px 6px", borderRadius: "3px", backgroundColor: "rgba(99,102,241,0.2)", color: "#818cf8", cursor: "pointer" }} onClick={() => setDraft({ ...draft, includeTags: draft.includeTags.filter((t) => t !== tag) })}>
              {tag} ✕
            </span>
          ))}
        </div>
        <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTag(tagInput.trim())} placeholder="Add tag..." style={{ padding: "4px 8px", borderRadius: "4px", border: "1px solid #444", backgroundColor: "#1a1a1a", color: "#eee", fontSize: "12px", width: "150px" }} />
      </div>

      <div style={{ marginBottom: "12px", display: "flex", gap: "12px" }}>
        <div>
          <div style={{ fontSize: "12px", color: "#888", marginBottom: "4px" }}>Scope:</div>
          <select value={draft.visibilityScope} onChange={(e) => setDraft({ ...draft, visibilityScope: e.target.value })} style={{ padding: "4px 8px", borderRadius: "4px", border: "1px solid #444", backgroundColor: "#1a1a1a", color: "#eee", fontSize: "12px" }}>
            <option value="issue">Issue hierarchy</option>
            <option value="project">Project</option>
            <option value="company">Company</option>
          </select>
        </div>
        <div>
          <div style={{ fontSize: "12px", color: "#888", marginBottom: "4px" }}>Max artifacts:</div>
          <input type="number" value={draft.maxArtifacts} onChange={(e) => setDraft({ ...draft, maxArtifacts: Number(e.target.value) })} style={{ padding: "4px 8px", borderRadius: "4px", border: "1px solid #444", backgroundColor: "#1a1a1a", color: "#eee", fontSize: "12px", width: "60px" }} />
        </div>
        <div>
          <div style={{ fontSize: "12px", color: "#888", marginBottom: "4px" }}>Max KB:</div>
          <input type="number" value={Math.round(draft.maxTotalBytes / 1024)} onChange={(e) => setDraft({ ...draft, maxTotalBytes: Number(e.target.value) * 1024 })} style={{ padding: "4px 8px", borderRadius: "4px", border: "1px solid #444", backgroundColor: "#1a1a1a", color: "#eee", fontSize: "12px", width: "60px" }} />
        </div>
      </div>

      <button onClick={handleSave} style={{ padding: "6px 16px", borderRadius: "4px", border: "none", backgroundColor: "#4f46e5", color: "#fff", cursor: "pointer", fontSize: "13px" }}>
        Save Rules
      </button>
    </div>
  );
}
