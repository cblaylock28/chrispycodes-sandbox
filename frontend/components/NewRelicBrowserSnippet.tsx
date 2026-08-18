'use client';

import Script from 'next/script';

export default function NewRelicBrowserSnippet() {
  const accountId = process.env.NEXT_PUBLIC_NEW_RELIC_ACCOUNT_ID || '';
  const trustKey = process.env.NEXT_PUBLIC_NEW_RELIC_TRUST_KEY || '';
  const agentId = process.env.NEXT_PUBLIC_NEW_RELIC_AGENT_ID || '';
  const applicationId = process.env.NEXT_PUBLIC_NEW_RELIC_APPLICATION_ID || '';
  const licenseKey = process.env.NEXT_PUBLIC_NEW_RELIC_LICENSE_KEY || '';

  const isConfigured = Boolean(licenseKey && applicationId);

  if (!isConfigured) {
    return (
      <script
        id="newrelic-browser-placeholder"
        dangerouslySetInnerHTML={{
          __html: `
            window.NREUM = window.NREUM || {};
            window.NREUM.info = {
              beacon: "bam.nr-data.net",
              errorBeacon: "bam.nr-data.net",
              licenseKey: "NR-SANDBOX-PLACEHOLDER",
              applicationID: "chrispycodes-frontend",
              sa: 1
            };
            console.log("[New Relic Browser] Placeholder snippet mounted. (Set NEXT_PUBLIC_NEW_RELIC_LICENSE_KEY for active RUM)");
          `
        }}
      />
    );
  }

  const snippet = `
    window.NREUM||(NREUM={});NREUM.info={beacon:"bam.nr-data.net",errorBeacon:"bam.nr-data.net",licenseKey:"${licenseKey}",applicationID:"${applicationId}",sa:1};
    NREUM.loader_config={accountID:"${accountId}",trustKey:"${trustKey}",agentID:"${agentId}",licenseKey:"${licenseKey}",applicationID:"${applicationId}"};
    !function(e,t,n){function r(n,a){e.NREUM.setCustomAttribute&&e.NREUM.setCustomAttribute(n,a)}e.NREUM.noticeError=e.NREUM.noticeError||function(e,t){console.warn("[NewRelic] Error noticed:",e,t)},e.NREUM.setCustomAttribute=r}(window,document);
  `;

  return (
    <>
      <script
        id="newrelic-browser-agent-config"
        dangerouslySetInnerHTML={{ __html: snippet }}
      />
      <Script
        id="newrelic-browser-agent-cdn"
        strategy="beforeInteractive"
        src="https://js-agent.newrelic.com/nr-spa-1225.min.js"
      />
    </>
  );
}
