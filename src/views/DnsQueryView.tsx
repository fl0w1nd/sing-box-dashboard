import { useState } from "react";

import { useApi } from "../app/context";
import { useStreamingAction } from "../app/hooks";
import { useI18n } from "../app/i18n";
import { Icon } from "../components/Icon";
import { Button, Card, Field, Select } from "../components/ui";
import type { DNSQueryLogEntry } from "../gen/daemon/extended_service_pb";
import { EntryDetailContent, EntryStatusBadge, QUERY_TYPES } from "./DnsView";
import { ToolsPageHeader } from "./ToolsView";

export function DnsQueryView() {
  const api = useApi();
  const { t } = useI18n();
  const [domain, setDomain] = useState("");
  const [queryType, setQueryType] = useState("A");
  const [entry, setEntry] = useState<DNSQueryLogEntry | null>(null);
  const { running, error, reportError, start, stop } = useStreamingAction();

  function clearResult() {
    setEntry(null);
    reportError("");
  }

  const query = () =>
    start(async (signal) => {
      setEntry(null);
      setEntry(await api.extended.queryDns(domain.trim(), queryType, signal));
    });

  return (
    <div className="page">
      <ToolsPageHeader title={t("DNS Query")} />
      <div className="settings-stack">
        <Card>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!running && domain.trim() !== "") {
                query();
              }
            }}
          >
            <Field label={t("Domain")}>
              <input
                className="input"
                value={domain}
                onChange={(event) => {
                  setDomain(event.target.value);
                  clearResult();
                }}
                placeholder="example.com"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                disabled={running}
              />
            </Field>
            <Field label={t("Type")}>
              <Select
                value={queryType}
                onChange={(type) => {
                  setQueryType(type);
                  clearResult();
                }}
                options={QUERY_TYPES.map((type) => ({ value: type, label: type }))}
                disabled={running}
              />
            </Field>
            <div className="row-actions" style={{ marginTop: 10 }}>
              {running ? (
                <Button key="cancel" variant="danger" onClick={stop}>
                  <Icon name="stop" size={13} />
                  {t("Cancel")}
                </Button>
              ) : (
                <Button key="query" type="submit" variant="primary" disabled={domain.trim() === ""}>
                  <Icon name="search" size={13} />
                  {t("Query")}
                </Button>
              )}
            </div>
          </form>
        </Card>
        {error !== "" && (
          <div className="banner error">
            <Icon name="warning_amber" />
            <div>{error}</div>
          </div>
        )}
        {entry !== null && (
          <Card title={t("Results")} actions={<EntryStatusBadge entry={entry} />}>
            <EntryDetailContent entry={entry} />
          </Card>
        )}
      </div>
    </div>
  );
}
