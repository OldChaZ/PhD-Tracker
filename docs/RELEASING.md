# Release checklist

Use this guide for a source, web and Android release. Mobile installers have separate signing and device testing steps.

## Prepare locally

1. Review the public name and copyright line in [LICENSE](../LICENSE) and the matching text in [index.html](../index.html). Check the sample screenshots, credits and [third-party terms](../THIRD_PARTY_NOTICES.md). Review every commit that will be shared with `git log --format=fuller --date=iso-strict main`. Check messages, author and committer names, emails, time zones, tags and earlier file contents. Git keeps previous versions even after you remove a file.
2. Update the release notes, the version in Settings and the service worker cache. Match the version in Android and both Xcode configurations. Increase Android’s version code and the iOS build number.
3. Run the checks below from the project root on a clean copy. The packaging script reads only paths in its explicit lists and writes to the ignored `dist/` directory.

```sh
node --test tests/*.test.cjs
python3 -B -m unittest discover -s tests
python3 tools/package_release.py --check-tracked
cd dist
shasum -a 256 -c SHA256SUMS
```

4. Extract the web archive in a separate location and follow its README. Use a fresh profile to test logging, restarting, restoring, reminders, offline use and the conference widget. Check the source archive separately. The archives exclude local backups, earlier builds and signing credentials.
5. Review `git status`, `git diff` and the exact files in `git ls-files`. Confirm that every intended change is committed and that the commit you will publish matches the packages. For future commits, a [GitHub-provided private email](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address) allows GitHub to associate contributions with your profile without displaying your personal email.

### Privacy checks

The packager checks for common signs of secrets, email addresses, personal paths, IP addresses and signing settings. It verifies the ZIP file list, contents and metadata. The optional `--check-tracked` flag also compares the Git file list with the source package and checks for pending changes. Only the current copy is scanned. Check previous commits and GitHub profile details separately.

If a binary asset changes, inspect it before updating [reviewed asset checksums](../tools/reviewed-assets.sha256). Use fictional examples in screenshots. Inspect image metadata for names, locations and camera details. For the Gradle wrapper, compare the JAR and distribution checksums against [Gradle’s published values](https://gradle.org/release-checksums/). Record each approved file’s SHA-256 using `shasum -a 256` and its project-relative path.

## Publish when ready

1. For the first release create an empty repository under the intended GitHub account. You can start private. Leave automatic creation of README, license and ignore files off because this project includes them. Connect the local repository to that destination and push the reviewed main branch.
2. Review the rendered README, screenshots, file list, commit identity, automation permissions and test results on GitHub. Enable private vulnerability reporting if available. Confirm public visibility before inviting others to fork.
3. Draft a [GitHub release](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository) for the approved commit. Use the version prefixed by `v`, for example `v1.2.0`. Add the relevant [release notes](../CHANGELOG.md), the checked source and web ZIPs and `SHA256SUMS`. Confirm the attached files and visibility before publishing.

## Update the hosted tracker

The README opens the live app directly. GitHub Pages serves the root of the separate `gh-pages` branch over HTTPS. A push to `main` alone leaves the live app unchanged.

1. Prepare a separate checkout of `gh-pages`. From the reviewed release, copy only the browser files listed in `FILES` in [tools/serve.py](../tools/serve.py) and the MIT license. Keep the empty `.nojekyll` file. Check that no other files are tracked on this branch.
2. Review the changes and the Git author, commit the web files and push `gh-pages`. Keep the same site address so returning users can reach their browser storage.
3. Once deployment finishes, open the README link on a phone. Confirm it shows the tracker, add it to the Home Screen and check that a sample entry survives reopening offline. Verify the download link in the README points to the intended release. Forks hosting their own copy should update the links in the README and guides to point to their own site.

## Mobile distribution

- For each Android update, keep the application ID and official signing key, increase the version code and test installation over the previous signed release with fictional records. Check the signing fingerprint against the [official Android release](../android/README.md#official-android-release).
- Name the signed release asset `PhD-Tracker.apk` and include `PhD-Tracker.apk.sha256` generated with `shasum -a 256 PhD-Tracker.apk > PhD-Tracker.apk.sha256`. The README uses GitHub’s latest release link. Confirm both assets are present before marking a release as latest. Update the source and web ZIP links for the new version and verify all three choices after publication.

- Keep development APKs, unsigned builds, signing keys and passwords out of the public downloads. See [Android signing and migration](../android/README.md).
- The [iPhone project](../ios/README.md) supports personal builds through Xcode. A simulator build or an unsigned device build cannot be installed as a public iPhone release.
- Test each phone with invented data, including notification delivery while locked, export, restore and upgrades. Review certificates, provisioning details and build paths in the final files before sharing. Keep private keys and credentials outside Git and outside the release folders.
