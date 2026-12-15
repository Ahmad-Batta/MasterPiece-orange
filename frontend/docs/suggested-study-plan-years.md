# Suggested four-year HU IT presentation

The course catalog in `backend/database/data/hu_it_study_plans.json` is unchanged. Its
`source_chart` field names the six supplied academic trees. The frontend uses the
advisory placement in `src/utils/studyPlanYears.js` to group catalog courses only.
Year placement never controls selection, prerequisites, credit thresholds, or saving.

The primary sequencing references are the HU trees for
[Data Science and AI](https://pic.hu.edu.jo/Upload/67000000/67050000/plan%20tree.pdf),
[Business Information Technology](https://pic.hu.edu.jo/Upload/67000000/67050000/Tree%20Plan%20_English.pdf),
[Computer Information Systems](https://pic.hu.edu.jo/Upload/67000000/67030000/English_Advisory.pdf),
[Computer Science](https://pic.hu.edu.jo/Upload/67000000/67010000/Tree%20Plan%204.pdf),
[Cybersecurity](https://pic.hu.edu.jo/Upload/67000000/67050000/Cybersecurity-Tree%20Plan.pdf), and
[Software Engineering](https://pic.hu.edu.jo/Upload/67000000/67020000/Tree%20Plan.pdf).
The supplied catalog does not contain official year or semester fields. Thus the
frontend assignment is a suggestion, especially for elective options and courses
listed alongside a tree. It should not be treated as an official schedule.

Foundation programming, mathematics, and supplementary business subjects appear
in years one and two. Courses that use these foundations advance to years two and
three. The specialization-specific adjustments in `majorOverrides` place later
data, business, systems, security, and software work in year four. Prerequisites
are always shown in the same or an earlier year. Every 80- or 90-credit threshold
course appears in year four. This year is a presentation suggestion; the original
credit threshold still decides availability.

Four three-credit specialization elective slots contribute **12 required credits**
to each displayed plan: 3 in year two, 3 in year three, and 6 in year four.
The distribution of those slots is advisory. All elective options remain visible;
their aggregate credit hours are not added to the annual requirement. Some option
placements differ from the original trees to keep their prerequisite course in the
same or an earlier year.

| Major | Courses by year 1 / 2 / 3 / 4 | Required catalog credits by year | Elective options by year | Mandatory catalog credits | Required elective credits |
| --- | --- | --- | --- | ---: | ---: |
| DS_AI | 11 / 9 / 11 / 13 | 29 / 25 / 21 / 30 | 0 / 1 / 5 / 4 | 93 | 12 |
| BIT | 12 / 13 / 10 / 11 | 26 / 31 / 21 / 27 | 2 / 3 / 4 / 3 | 93 | 12 |
| CIS | 12 / 18 / 8 / 10 | 32 / 31 / 18 / 24 | 0 / 6 / 3 / 3 | 93 | 12 |
| CS | 11 / 14 / 13 / 10 | 27 / 29 / 25 / 24 | 0 / 4 / 5 / 3 | 93 | 12 |
| CYBER | 9 / 17 / 10 / 12 | 23 / 31 / 21 / 29 | 0 / 5 / 4 / 2 | 92 | 12 |
| SE | 9 / 11 / 10 / 11 | 23 / 31 / 21 / 27 | 0 / 1 / 4 / 3 | 90 | 12 |

The 33-credit annual target cannot be reached from these catalog courses alone.
Across four years the catalog represents 102–105 required credits, leaving 27–30
credits relative to a 132-credit degree target. University requirements visible in
the trees, but absent from the catalog, account for this gap. No placeholder
courses or invented credits were added. Year-to-year differences also reflect
prerequisite sequencing and the final-year training/project thresholds.
