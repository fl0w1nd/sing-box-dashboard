import { create, type MessageInitShape } from "@bufbuild/protobuf";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { DNSQueryLogEntrySchema } from "../gen/daemon/extended_service_pb";
import { EntryDetailContent } from "./DnsView";

vi.mock("../app/i18n", () => ({
  useI18n: () => ({ language: "en", t: (key: string) => key }),
}));

function detail(fields: MessageInitShape<typeof DNSQueryLogEntrySchema>) {
  const entry = create(DNSQueryLogEntrySchema, { method: "exchange", queryType: "A", ...fields });
  return renderToStaticMarkup(<EntryDetailContent entry={entry} />);
}

describe("DNS query details", () => {
  it("keeps each upstream's route, response code, answers and error together", () => {
    const html = detail({
      rules: [{ index: 1, rule: "domain_suffix=test", action: "route(local)" }],
      upstreams: [
        { server: "local", detour: "tail-endpoint", rcode: "NXDOMAIN", answers: ["CNAME missing.test."], rejected: true },
        { server: "remote", address: "https://resolver.test/dns-query", detour: "proxy", rcode: "SERVFAIL", error: "exchange failed" },
      ],
    });
    for (const value of [
      "domain_suffix=test", "route(local)", "tail-endpoint", "NXDOMAIN", "CNAME missing.test.",
      "Rejected by a later rule", "https://resolver.test/dns-query", "proxy", "SERVFAIL", "exchange failed",
    ]) {
      expect(html).toContain(value);
    }
  });

  it("distinguishes a zero TTL from a lookup without a TTL", () => {
    expect(detail({ answers: ["A 192.0.2.1"], rcode: "NOERROR" })).toContain(">0s<");
    expect(detail({ method: "lookup", answers: ["192.0.2.1"] })).not.toContain("TTL");
  });

  it("labels an empty success without treating a failed query as empty", () => {
    expect(detail({ rcode: "NOERROR" })).toContain("No records");
    expect(detail({ rcode: "NXDOMAIN" })).not.toContain("No records");
    expect(detail({ error: "timeout" })).not.toContain("No records");
  });
});
