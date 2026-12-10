"""Apply an authenticated form submission to the public availability list."""
import json
import os
import re
from pathlib import Path

catalog = json.loads(Path("transfers/catalog.json").read_text())
path = Path("transfers/listings.json")
listings = json.loads(path.read_text())
form = json.loads(os.environ["FORM_INPUTS"])
operation = form["operation"]


def nationality():
    if form["nationality"] == "Other nationality":
        code = form.get("country_code", "").strip().upper()
        if code not in catalog["regions"]:
            raise SystemExit("Enter a valid two-letter country code, such as PH.")
        return code
    options = {f"{names[0]} ({code})": code for code, names in catalog["nationalities"].items()}
    if form["nationality"] not in options:
        raise SystemExit("Choose a nationality from the list.")
    return options[form["nationality"]]


def skill_labels():
    labels = [pair for key, pair in catalog["skills"].items() if form.get(key) is True]
    for value in re.split("[,،]", form.get("extra_skills", "")):
        if not value.strip():
            continue
        parts = [part.strip() for part in value.split("/")]
        if len(parts) > 2 or any(not part or len(part) > 64 or
                                 not all(c.isalpha() or c in " -’'" or 0x064B <= ord(c) <= 0x065F for c in part)
                                 for part in parts):
            raise SystemExit("Enter skill names only. Separate skills with commas and translations with a slash.")
        pair = next((known for known in catalog["skills"].values() if len(parts) == 1 and
                     any(parts[0].casefold() == label.casefold() for label in known)), [parts[0], parts[-1]])
        if pair not in labels:
            labels.append(pair)
    if not labels or len(labels) > 16:
        raise SystemExit("Choose or enter between one and sixteen skills.")
    return labels


if operation != "View listings":
    slot = str(form["slot"])
    if not slot.isascii() or not slot.isdigit() or int(slot) < 1:
        raise SystemExit("Use a positive whole number for the listing number.")
    slot = str(int(slot))
    if operation == "Remove listing":
        listings.pop(slot, None)
    elif operation == "Save listing":
        listings[slot] = {"country": nationality(), "skills": skill_labels()}
    else:
        raise SystemExit("Unknown operation.")
    ordered = dict(sorted(listings.items(), key=lambda item: int(item[0])))
    path.write_text(json.dumps(ordered, indent=2, ensure_ascii=False) + "\n")

with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as summary:
    print("## Local transfers\n", file=summary)
    if not listings:
        print("No listings.", file=summary)
    else:
        print("| Listing number | Nationality | Skills |\n|---|---|---|", file=summary)
        for slot, entry in sorted(listings.items(), key=lambda item: int(item[0])):
            code = entry["country"]
            country = catalog["nationalities"].get(code, [code])[0]
            skills = ", ".join(pair[0] for pair in entry["skills"])
            print(f"| {slot} | {country} | {skills} |", file=summary)
