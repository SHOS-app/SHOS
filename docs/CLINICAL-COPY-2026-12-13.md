# DoxyPEP notification copy — 13 Dec 2026

The DoxyPEP reminder now states two facts and names the medicine:

> DoxyPEP — first eligible activity: {date}; no DoxyPEP dose logged since this.
> Always take as agreed with your medical team/doctor.

Why:
- Naming DoxyPEP avoids ambiguity for anyone tracking several medications.
- "First eligible activity" and "no dose logged since this" are records of what
  the app holds, not advice. No window length is printed and there is no
  instruction to take a dose.
- The clinician line is retained because it is the settled clinical-wording
  decision and is guarded by `clinicalCopyGuard.test.js`.

The date is formatted in UTC because stored dates use the fake-UTC convention;
the day shown must not shift with device timezone.
