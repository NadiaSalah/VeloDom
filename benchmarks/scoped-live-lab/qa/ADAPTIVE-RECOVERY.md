# Adaptive experiment recovery

Initial exact frozen build run completed 420/420 functional checks (15 arms × desktop and mobile ×14), 7/7 actual browser races and 4/4 independent backend tests. Timing started but cloud workspace went reconnecting/offline at first fast profile rotation; the file write failed with ENOENT and the entire scratch workspace was replaced after reattachment. Three finalized VeloDom fast samples and printed fourth React snapshot sample were observed in console but raw JSON vanished. They are deliberately excluded from the recovered timing results, not mixed with new replications or falsely counted. 

Source checkpoint branch restored exact server/helper/policy hashes:
server 0ccca809ac7cfc3500d89aa3b74818d173e58c9c94ed52006fe4a6bf5a4995a6
helper 765f992694826c179c911a4db24afbf6352c8559db5fa6f911316f5596bb2a59
policy ea37ceedf4fe92c8f1c0a75429e01cc85f9f823c4d5263151b81bbe3af557cbf

Reconstructed runner using previous PR6 QA code and same adaptive protocol; exact pinned dependencies rebuilt. Requalified all 15 arms on real 390px mobile (210 retained functional assertions), exact seven browser races and four backend cases. Previous 420 observed remains a separate historical result without retained raw. No double counting. This recovery requalifies mobile and actual fast desktop timing also asserts exact content/keys and active stream.

For environment resilience, write each raw JSON via temp-file + atomic rename, root checkpoints source and batches of completed samples. First full 30-profile rotation before dynamic trace coverage, then additional rotations using QA_RESUME=1 to skip only already finalized profile/iteration records. A missing interrupted sample is rerun, never fabricated. Report any further interruption, source checksum changes and measured run counts. No remote write was made by independent QA.
