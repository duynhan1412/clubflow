W3C Nu HTML Checker results for the rendered PA#3 React screens
Checked: 2026-11-30 by POSTing each page's rendered DOM (document.documentElement.outerHTML after the API data loaded, client/dist served by vite preview against the normal-mode mock, 1280 px viewport) to https://validator.w3.org/nu/?out=json

| Screen | Route | Errors | Other messages | SHA-1 of checked HTML |
| --- | --- | ---: | --- | --- |
| public-campaign | `/` | 0 | none | 89b045f861533542e686e4519269ebb7e910e014 |
| signin | `/signin` | 0 | none | 412ca239b5a28dfa298d66d3a80a147591d46a2f |
| executive-home | `/executive` | 0 | none | c5051e6962a2531efbd3326b32a66d4d4e6e7658 |
| campaign-editor | `/executive/campaigns/fall-2026` | 0 | none | ee6424cf05c65a702f55c00f742e3f2472b4382c |
| interview-setup | `/executive/campaigns/fall-2026/interview-setup` | 0 | none | 49025afea868e371e3736363117287fd48da0351 |
| review | `/executive/campaigns/fall-2026/applications?selected=A01` | 0 | none | dca522352aabdf6351044ebe953cf98ad757a57e |
| schedule | `/executive/campaigns/fall-2026/schedule` | 0 | 4 × info/warning: Article lacks heading. Consider using “h2”-“h6” elements to add identifying headings to all articles. | ad62d9a1c4a55cad567dc7525f2dd1732e7ce743 |
| results | `/executive/campaigns/fall-2026/results` | 0 | none | 22a8b7a15a86209a0838123d25835a961c7b56e5 |
| applicant-home | `/applicant` | 0 | none | 5a40ce5477bc5b2bc37014c24cb32d796dd47ff0 |
| application-detail | `/applicant/applications/A01` | 0 | none | 8c09673dd6faa047ad65be0995299be9905f9b20 |
| apply | `/campaigns/fall-2026/apply` | 0 | none | f186f89166e6d1a369b2b9df42d21f5e2e1db6b1 |
| notifications | `/applicant/notifications` | 0 | none | 1cfca49e1a3007bcbca068c0f1fb54b63283caa1 |
| interviewer | `/interviewer` | 0 | none | 34cae608f9af3d18cc5b93a7d58e1936339dbcc3 |
| results-confirmed | `/executive/campaigns/fall-2026/results (after confirmation)` | 0 | none | c01e25e56b760e9bf566c943f3a0ff48e090d15a |
| schedule-confirmed | `/executive/campaigns/fall-2026/schedule (after confirmation)` | 0 | 4 × info/warning: Article lacks heading. Consider using “h2”-“h6” elements to add identifying headings to all articles. | aff093c8c398f9bd0b00ea41d8a6948f1131b866 |
| review-locked | `/executive/campaigns/fall-2026/applications?selected=A02 (after confirmation)` | 0 | none | f2208a0a165a771755733d9a3e01d2aa0c87fa0c |
| interviewer-confirmed | `/interviewer (after confirmation)` | 0 | none | b8100e9471e33b8c1efcd4b518b3fcccee7e0ae4 |
| applicant-home-confirmed | `/applicant (after confirmation)` | 0 | none | 7a5129eeb5f56ffcedbaf1e1408d6a8e7decbe05 |

Total errors: 0
