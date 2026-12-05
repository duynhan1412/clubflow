# PA#4 campaign and application edge cases

Recorded on 2026-12-05. The HTTP audit ran against Express on Node 22 and a disposable PostgreSQL 17 database with `APP_TODAY=2026-11-06`. Start each scenario from a fresh seed. Create any extra campaign, position and interview setup through the API. Use `exec` for configuration and `studentA` or `studentB` for submissions.

The existing R1 tests and Classroom replay passed. The following scenarios reproduced gaps that those checks did not exercise.

## An applicant submits an availability selection from an older setup

1. Create and publish a campaign accepting applications on `APP_TODAY`, with one valid position and no applications. Use an interview date of 2026-11-18 and generate 20-minute slots beginning at 09:00.
2. As the applicant, read the public campaign and retain the first selection, `slot-1` at 09:00–09:20 on 2026-11-18.
3. As Executive, change the setup to 2026-11-19, 10:00–10:20, while the campaign still has no applications. The public response now shows `slot-1` for the new date and time.
4. Submit an otherwise valid C5 multipart form with the original `slot-1` selection. The audit received `201` and found the application linked to the new date and time.

The audit also reproduced a concurrent variant with three original slots from 09:00 to 10:00. Pause application inserts after C5 has read the old setup, let the C4 update commit a single 30-minute slot at 09:30, then resume the inserts. The form with the retired `slot-3` received `500 INTERNAL_ERROR` from a foreign-key violation. The form with the reused `slot-1` received `201` and was linked to 09:30–10:00 instead of 09:00–09:20.

**Proposed regression acceptance.** Review slot identity with Nhân and Dũng. Preserve IDs on a no-op setup save and give a changed slot a fresh ID when its date or time changes. Cover both a form opened before the edit and a submission already in flight when the edit commits. A stale selection receives `400 VALIDATION_FAILED` at `availabilitySlotIds`, leaves no application or CV, and can be retried after reading C1 and explicitly selecting a current slot. Verify that the form retains its other entered values. With an application already saved, verify that changing the interview date is refused and that changing the window or duration preserves the saved slot IDs and ranges. [C4 slot rules](../../docs/api/03-interview-setup.md#put-request-fields) · [C5 submission contract](../../docs/api/04-applications.md) · [C8 schedule fields](../../docs/api/05-schedules.md#schedule)

## A campaign, department or position ID exceeds the database key limit

1. As Executive, submit a normal Draft with short campaign, department and position IDs and expect `201`.
2. Repeat with a different campaign ID and a 4,096-character, high-entropy ASCII ID in exactly one field. Test the campaign ID, the first department ID and the first position ID independently, using distinct campaign IDs for the nested cases.
3. Each oversized request returned `500 INTERNAL_ERROR`. PostgreSQL reported that the key exceeded the B-tree index size. In the audited position case, a subsequent Executive GET returned `404`, confirming the failed creation did not leave the Draft behind.

**Proposed regression acceptance.** Check acceptance at 255 UTF-8 bytes and refusal at 256, including multibyte inputs. Cover the campaign ID on POST and department and position IDs on both POST and PATCH. Check `400 VALIDATION_FAILED` at the relevant field path. After a refused create, an Executive read of the attempted campaign returns `404`. After a refused PATCH, reload the original Draft and compare its fields and position IDs. [C3 write fields](../../docs/api/02-campaigns.md#write-fields-and-lifecycle)

## An application is in flight when an Executive changes the intake period

1. Create an intake campaign open from 2026-11-06 through 2026-11-12, with valid interview setup and one position. Start an otherwise valid application on `APP_TODAY`.
2. Pause the application insert after C5 has read the campaign and checked that it is open. Via C3, patch `opensOn` to 2026-11-07. Wait for the patch to return `200`, then let the insert continue.
3. The audit received `201` for the application even though the campaign's new opening date was already visible through C1.

**Proposed regression acceptance.** Review with Nhân and Dũng. If the intake edit commits first, C5 uses the existing `409 CAMPAIGN_CLOSED` response and leaves no new application or CV. If the application saves first, verify that it remains available for review and scheduling even when the edit puts its submission date outside the revised intake. Confirm that treatment of existing applications before adopting it in the contract. Exercise both write orderings and preserve the ordinary closed-campaign and duplicate-application responses. [C3 intake rules](../../docs/api/02-campaigns.md#write-fields-and-lifecycle) · [C5 processing order](../../docs/api/04-applications.md)

## Additional checks to run

These cases come from reviewing the contracts and server code. Their expected responses are acceptance criteria for future checks.

### C1 selects the public campaign across intake boundaries

Verify that the public collection prefers an open intake to a future or closed one, including an intake whose opening and closing date are both `APP_TODAY`. Publish the future campaigns before the open campaign so setup respects the first-publication rule. With no open intake, check that the collection selects the earliest upcoming campaign. With only closed campaigns, check that it selects the most recently closed campaign. Read an earlier Published campaign by ID and a Draft by ID to verify `200` and `404`, respectively. [C1 public reads](../../docs/api/02-campaigns.md#get-apicampaigns--c1)

### C3 publishes or edits overlapping intakes

Submit first-publication requests concurrently for two otherwise valid Drafts with overlapping periods. Expect one `200` and one `409 ACTIVE_CAMPAIGN_EXISTS` with errors at `opensOn` and `closesOn`. Read both campaigns through C3 to verify that the refused one is still Draft. Also check a shared closing/opening day, consecutive days, and a Published PATCH that introduces an overlap. Separately, attempt to publish a time period that does not overlap a currently open intake. Expect `409 ACTIVE_CAMPAIGN_EXISTS` with empty `fieldErrors` and `applicationIds`. [C3 publication and intake rules](../../docs/api/02-campaigns.md#write-fields-and-lifecycle)

### C3 removes a referenced position

On a fresh seed, cover a position referenced only by C4 interviewer qualifications and a change that would remove positions referenced by both qualifications and applications. In the first case, expect `409 REFERENCED_DATA_LOCKED` at `departments` with empty `applicationIds`. Remove the qualification through C4 and verify that the same C3 edit then succeeds. In the second case, verify that application references take precedence and return the affected application IDs. After either refusal, read back the campaign and interview setup to check that both are unchanged.

For an in-flight C5 submission, check both write orderings. If the position removal commits first, the proposed response is `400 VALIDATION_FAILED` at `positionId` with no stored application or CV. If C5 commits first, C3 must refuse the removal with `409 REFERENCED_DATA_LOCKED` and the new application ID. Review the in-flight behavior with both owners before adding it to the contract. [C3 position references](../../docs/api/02-campaigns.md#write-fields-and-lifecycle) · [C4 position qualifications](../../docs/api/03-interview-setup.md#put-request-fields) · [C5 field validation](../../docs/api/04-applications.md#post-apicampaignscampaignidapplications--c5-apply)

### C4 setup edits are visible on the next schedule read

After generating a Draft through C8, deselect the room on one assignment through C4 and immediately issue `GET /schedule`. The row keeps its assigned time, interviewer and room, and becomes Conflict with a reason naming the room. Select the room again through C4 and repeat the GET to verify that the conflict clears without moving the assignment. This check needs the C8 read endpoint. [C4 Draft recheck](../../docs/api/03-interview-setup.md#put-request-fields) · [C8 deselected-room example](../../docs/api/05-schedules.md#cross-resource-edit--save-a-draft-with-a-deselected-room)

### C9 confirmation locks C3 and C4 writes

From a fresh seed, repair the Draft through the API and confirm it through C9. Verify that C3 PATCH and publish and C4 PUT all return `409 CAMPAIGN_LOCKED` and that the public C1 and Executive C3/C4 reads still return the saved configuration. The earlier write-lock check used a Confirmed PostgreSQL fixture. This replay needs the C9 confirmation endpoint. [C3 shared errors](../../docs/api/02-campaigns.md#shared-errors-and-mock-modes) · [C4 errors](../../docs/api/03-interview-setup.md#errors-and-mock-modes) · [C9 confirmation](../../docs/api/05-schedules.md#confirm--c9)
