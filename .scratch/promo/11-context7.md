# Claim russkit on Context7 with context7.json

Design: `docs/design/promo.md` Q49–Q50. ADR 0026. Context7 claiming docs:
https://context7.com/docs/howto/claiming-libraries (checked 2026-12-18).

## What to build

- `context7.json` at the repo root, with exactly the JSON the claim modal generates:

      {
        "url": "https://context7.com/nightlightmare/russkit",
        "public_key": "pk_…"
      }

  `url` must match the library page exactly: case-sensitive, no trailing slash.

- Nothing else in the file. Title, description, folders and rules are Context7 UI settings, not
  file fields.
- Docs: `docs/spec.md` §5 tree lists `context7.json` ("Context7 ownership claim, not published").

## Acceptance criteria

- [ ] `context7.json` is valid JSON with only `url` and `public_key`.
- [ ] It is on the default branch, so the claim fetch can find it.
- [ ] `npm pack --dry-run` does not list `context7.json`.
- [ ] `uv build` output does not contain it.
- [ ] After merge, the maintainer clicks **Claim Library**, and the library shows as owned in
      Context7's Library Owners.
- [ ] No changeset.
- [ ] `Needs: maintainer`:
  1. Add the repo at https://context7.com/add-library (public GitHub repo
     `nightlightmare/russkit`) if `https://context7.com/nightlightmare/russkit` does not exist
     yet. Best done after slices 08 and 09 land, so the first index includes them.
  2. On the library page, click **Claim**, copy the JSON (the `public_key`) and put it in this
     PR. The agent cannot obtain it.
  3. After merge, click **Claim Library** in the modal.
  4. In Library Owners, set:
     - Project Title: `russkit`.
     - Description: "Russian dev toolkit for TypeScript and Python: plural forms, amounts in
       words (сумма прописью) with VAT, INN/KPP/OGRN/SNILS/BIK/account validation, +7 phones,
       full-name declension. Zero dependencies."
     - Folders to Exclude: `fixtures`, `test`, `python/tests`, `scripts`, `docs/design`,
       `.changeset`, `.github`, `site`.
     - Files to Exclude: `CHANGELOG.md`, `pnpm-lock.yaml`, `uv.lock`.
     - Custom Rules:
       1. "Import from subpaths: `russkit/requisites`, `russkit/words`, `russkit/plural`,
          `russkit/phone`, `russkit/names`, `russkit/regions`; Python: `from russkit.requisites
          import validate_inn`."
       2. "Validators never throw; check `result.valid` and map `result.error` with `messages`."
       3. "Pass money as a string or as minor units (`amountInWordsFromMinor`), never a float."
       4. "`amountWithVat` requires `rate`; `null` means «без НДС»."
       5. "`declineName` takes `{ last, first, middle }`, not a single string."
       6. "Python names are snake_case versions of the TypeScript names; results are frozen
          dataclasses."

No code dependencies. Best after 08 and 09; blocked on the maintainer's `public_key`.
