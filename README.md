# SpareSetu

SpareSetu helps a factory source an urgent part while the supplying factory protects its reserve. A dealer can agree to replace the released unit. The requesting factory records its restart separately from the supplier accepting the replacement.

## Rescue dashboard

The dashboard combines active requests, recent activity, Part Rescue Radar, local inventory search and the downtime clock. Select the factory illustration to focus the radar. Pick a supplier and choose **Details → Browse listings** to inspect its inventory. Select **Directory** or the location to filter partners by industrial area and type.

Enter a part number in **Find spare parts** and press Enter. Open a result to compare specifications and request confirmation. The dashboard and factory workspace share one clock per factory.

Use the profile menu for demo sign-in, registration and role switching. **Join the Supply Network** opens supplier registration. **Demo guide** includes the recovery steps and project background. Older bookmarks open the dashboard or the relevant dialog.

| Destination | Route | Try |
| --- | --- | --- |
| Rescue dashboard | `#/dashboard` | Search local stock, check the radar and track downtime. |
| Buyer | `#/buyer/overview` | Run the downtime clock with a sample hourly cost. Search for a part or submit an emergency request. |
| Technical search | `#/buyer/search` | Use the sample bearing. Compare the base number across variants. Inspect the full code and specifications before requesting confirmation. |
| Supplier | `#/supplier/overview` | Review incoming requests and ask for clarification. Choose Buy or replacement in kind. |
| Inventory | `#/supplier/inventory` | Download the CSV template, validate stock rows and edit quantities. |
| Procurement | `#/buyer/procurement` | Review offers, reserve stock and open the handover controls. |

For the installable version, run `npm run build` and `npm run preview` from this folder. Open the printed local URL while connected. The production service worker stores only public app files. The install option appears in Settings when the browser offers it. While offline, the installed app shows a snapshot and saves unsent requests. Resume drafts in Emergency requests and submit them after reconnecting. The portable HTML runs as a separate, self-contained local simulation.

The demo has no accounts or real authentication. A display name and selected organization are local profile choices. Use only fictional data. The local repository in `src/store.ts` and catalog service in `src/catalog.ts` are integration points for shared persistence and technical search. A production service must enforce identity and permissions, stock holds, approved specification changes and supplier responses. Individual browser profiles do not share state.

Use `npm run check:workspaces` after a production build to exercise the web routes, responsive layout, CSV, sourcing, keyboard navigation and offline shell.

## Run the demonstration

Open **SpareSetu.html** in Chrome or Edge. It contains the app, fonts and artwork. Browser storage must be enabled. **SpareSetu-Walkthrough.mp4** is a two-minute silent, captioned walkthrough made from the running app.

Choose **Reset demo** at the bottom of the dashboard before rehearsing. This replaces local demo records and drafts with fresh examples. It also restarts the timers. Use **Demo guide** to see the short version of the scenario.

| Step | What to show |
| --- | --- |
| 1 | As Aarav Motors, choose **Raise SOS**, **Use sample bearing**, then **Submit SOS**. The required code is SKF 6205-2RS1/C3. |
| 2 | Compare the stale listing, missing manufacturer, different manufacturer and changed suffix. Only exact listings can be confirmed. |
| 3 | Open **Supplier desk** as Pragati Engineering. On the newest request, select **Confirm stock**. Show three on hand, two protected and one releasable. Keep **Use now & replenish**, check the physical inspection box and confirm. |
| 4 | Choose **Simulate dealer acceptance**, then **Review & reserve**. Approve suitability and terms separately. The sample ₹1,399 quote includes ₹850 for the replacement, ₹150 for transport and ₹399 for coordination. |
| 5 | On the dashboard, open the other bearing SOS. Pragati has zero releasable units. Return to the reserved SOS. |
| 6 | Mark the part ready, collected and delivered. Inspect the receipt, accept it, record installation and confirm restart. The replacement remains open. |
| 7 | In **Replenishment**, mark the replacement ordered, received and accepted. In **Supplier desk → Stock**, Pragati now has three bearings again. |

Use the factory menu at the top right to change the requester, supplier or coordinator. The same factory can perform either side of different rescues. The coordinator queue shows unanswered requests, repair referrals, dealer approvals and overdue actions. The queue and activity log cover the whole demo network.

## Other paths

- For a purchase, open the V-belt request and review a confirmed offer, or select **Buy** during supplier confirmation. A purchase has no replacement obligation.
- To test expiry or cancellation, reserve an exact offer. A hold ends after 30 minutes or when cancelled. Collection reduces physical stock. Failed delivery or rejection reopens sourcing and keeps the collected stock out of inventory. Any outstanding replacement remains visible for follow-up.
- To try incomplete intake, leave the code blank, add a description or photo and submit the SOS. Use **Escalate** or **Repair assessment**. The latter records a referral to the simulated repair provider. No repair is automatically approved.
- Use **Add stock** to enter a part and its minimum kept. JPEG, PNG and WebP photos up to 900 KB are available for manual review. Closing an intake form preserves its draft in this browser.

## Limits and assumptions

This is a fictional, single-browser demonstration. Use sample data only. Local storage is shared across roles, has limited capacity and may be cleared by the browser. A different browser, file path or server address can start with a separate dataset. There is no production authentication, multi-factory synchronization, stock guarantee, live dispatch, external messaging, image recognition or payment processing.

The demo treats a stock check as stale after 24 hours. It requires physical confirmation for every offer, even for fresh stock. A quote expires in 30 minutes. For a replenishment, the dealer must accept before reservation. When a hold would expire before the quoted pickup time, wait until nearer readiness or get a new quote.

Distances are fictional. Travel uses three minutes per sample kilometre. A vehicle reaches the supplier after ten minutes for arranged delivery or one travel leg for self-pickup. Departure uses the later of vehicle arrival and supplier readiness. Add travel and five minutes for handover. Event timestamps show local demo actions. The impact calculator uses independent, editable assumptions, including installation on both routes.

[CHECKLIST.md](CHECKLIST.md) tracks all 24 modules. The 44 Now items are covered in the demo. Pilot and Later work remains on the roadmap.

## Develop and verify

Use Node.js 24 and npm from this directory. Run the commands below in order for a clean build and the browser checks.

```sh
npm ci
npm run build
npm test
npm run lint
npm run check
```

- `npm run dev` starts Vite on the loopback interface.
- `npm run build` type-checks the source, writes the static site to `dist` and builds the portable HTML.
- `npm run check` uses headless Chrome with network access disabled at desktop and phone widths.
- `npm run record` regenerates the MP4 from a clean browser session. The browser scripts also support Edge with the environment variable `CHROME_CHANNEL` set to `msedge`.

The domain rules and tests live in `src/model.ts` and `src/model.test.ts`. The sample data is in `src/sample.ts`. The browser store serializes edits with Web Locks when available and checks current stock before each reservation. Production use would require transactional checks on a shared server.
#   S p a r i Q  
 #   S p a r i Q  
 