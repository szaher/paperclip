import { useState } from "react";
import { usePluginData, useHostContext, type PluginDetailTabProps } from "@paperclipai/plugin-sdk/ui";
import { ArtifactCard } from "../components/ArtifactCard.js";
import { ArtifactPreview } from "../components/ArtifactPreview.js";
import { ContextRulesEditor } from "../components/ContextRulesEditor.js";
import { ContextPreview } from "../components/ContextPreview.js";

export function IssueArtifactsTab({ context }: PluginDetailTabProps) {
  const { companyId, entityId: issueId } = context;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: issueArtifacts, loading, refresh } = usePluginData<{
    artifacts: Array<{ id: string; data: any; createdAt: string }>;
    total: number;
  }>("artifacts.list", { companyId, issueId, limit: 50 });

  const { data: rulesData, refresh: refreshRules } = usePluginData<{
    agentRules: any;
    issueRules: any;
    defaults: any;
  }>("context-rules.get", { issueId });

  const issueData = issueArtifacts?.artifacts ?? [];

  return (
    <div style={{ padding: "16px", color: "#ccc" }}>
      <div style={{ marginBottom: "24px" }}>
        <h3 style={{ margin: "0 0 12px 0", fontSize: "15px", color: "#eee" }}>
          This Issue ({issueData.length})
        </h3>
        {loading && <div style={{ color: "#888" }}>Loading...</div>}
        {issueData.map((artifact) => (
          <ArtifactCard
            key={artifact.id}
            artifact={artifact}
            onClick={() => setSelectedId(artifact.id)}
          />
        ))}
        {issueData.length === 0 && !loading && (
          <div style={{ color: "#888", fontSize: "13px" }}>
            No artifacts for this issue yet.
          </div>
        )}
      </div>

      <div style={{ borderTop: "1px solid #333", paddingTop: "16px" }}>
        <h3 style={{ margin: "0 0 12px 0", fontSize: "15px", color: "#eee" }}>
          Context Injection Rules
        </h3>
        {rulesData && (
          <>
            <ContextRulesEditor
              scope="issue"
              scopeId={issueId!}
              rules={rulesData.issueRules ?? rulesData.defaults}
              onSaved={refreshRules}
            />
            {companyId && issueId && (
              <div style={{ marginTop: "12px" }}>
                <ContextPreview companyId={companyId} agentId="" issueId={issueId} />
              </div>
            )}
          </>
        )}
      </div>

      {selectedId && companyId && (
        <ArtifactPreview
          artifactId={selectedId}
          companyId={companyId}
          onClose={() => setSelectedId(null)}
          onDeleted={() => { setSelectedId(null); refresh(); }}
        />
      )}
    </div>
  );
}
