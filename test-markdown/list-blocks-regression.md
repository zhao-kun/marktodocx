# List Nested Blocks Regression Fixture

This fixture verifies that indented code blocks, tables, blockquotes, continuation paragraphs, and nested lists inside Markdown list items are preserved in order without being dropped.

## Ordered Runbook Steps

1. **Unpack the release.** Enter the target directory and verify checksums before extracting.

   ```bash
   sha256sum -c release.tar.sha256 && tar -xf release.tar
   cd release-offline
   ```

2. **Generate dry-run plan.** Run the planner in `release-offline/` and inspect its input sources.

   ```bash
   ./deploy.sh initial --environment test --site-dir /data/sites/test --plan
   ```

   | Source | Fields Collected |
   | --- | --- |
   | Management directory `.operator/site.test.json` | Node names, IPs, and `config/profile.json` settings |
   | Site configs `/data/business-config-test/` | Backend `config.json`, frontend `config.js`, and `harbor-ca.crt` |

3. **Review and override values.** Open `plan.json` from the generated `run_directory`.

   **Where should invalid values be fixed?** Edit the source files under `config_root` before re-running step 2:

   | Field | Source File |
   | --- | --- |
   | Gateway secret | `gpu-config/config.json` |
   | Worker registry | `worker-config/buildkitd.toml` |

   > Always re-run the dry-run planner after editing source configuration files.

   - **Wrong directory.** Pass `--config-root <dir>` on step 2 and keep the flag on step 4.
   - **Wrong credentials.** Pass `--credentials-file <path>` on both commands.

4. **Execute live update.** Repeat the validated command without `--plan`.

   If a prior run partially succeeded, completed services reuse `current.json` automatically.

   ```bash
   ./deploy.sh initial --environment test --site-dir /data/sites/test
   ```

## Unordered List With Nested Blocks

- Check the cluster state before rollout:

  ```bash
  kubectl get pods -n test-ns
  ```

  | Check | Expected |
  | --- | --- |
  | Ready pods | `100%` running |

- Confirm ingress routing after rollout.

## Custom Start Number

5. Verify post-rollout health metrics.
6. Archive `result.json` for audit records.
