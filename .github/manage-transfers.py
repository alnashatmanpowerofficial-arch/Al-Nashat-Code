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


def valid_skill(value):
    # Qualification levels may contain a number, e.g. "SLBFE Trained [NVQ LEVEL 3]".
    words = re.sub(r"\b(level|المستوى)\s+[0-9٠-٩]{1,2}\b", r"\1", value, flags=re.IGNORECASE)
    words = re.sub(r"\b[0-9٠-٩]{1,2}\s+years?\b", "years", words, flags=re.IGNORECASE)
    return any(c.isalpha() for c in words) and all(
        c.isalpha() or c in " []()-’'" or 0x064B <= ord(c) <= 0x065F for c in words
    )


def skill_labels(selected, extra):
    labels = [pair for key, pair in catalog["skills"].items() if selected.get(key) is True]
    for value in re.split("[,،]", extra):
        if not value.strip():
            continue
        parts = [part.strip() for part in value.split("/")]
        if len(parts) > 2 or any(not part or len(part) > 64 or
                                 not valid_skill(part)
                                 for part in parts):
            raise SystemExit("Enter skill names only. Separate skills with commas and translations with a slash.")
        pair = next((known for key, known in catalog["skills"].items() if len(parts) == 1 and
                     any(parts[0].casefold() == label.casefold() for label in (key, *known))), [parts[0], parts[-1]])
        if pair not in labels:
            labels.append(pair)
    if not labels or len(labels) > 16:
        raise SystemExit("Choose or enter between one and sixteen skills.")
    return labels


def positive_number(value, field):
    digits = str(value).strip()
    if not digits.isascii() or not digits.isdigit():
        raise SystemExit(f"{field} must be a positive whole number.")
    number = int(digits)
    if not 1 <= number <= 2**53 - 1:
        raise SystemExit(f"{field} must be a positive whole number within the supported range.")
    return number


def make_listing(country, workers, selected, extra, experience="Not specified"):
    if country not in catalog["regions"]:
        raise SystemExit(f"Unknown country code '{country}'. Use a two-letter code such as PH.")
    experience_options = {"not specified": None, "experienced": "experienced", "first timer": "first_timer"}
    choice = experience.strip().casefold().replace("_", " ").replace("-", " ") or "not specified"
    if choice not in experience_options:
        raise SystemExit("Experience must be Experienced, First timer, or Not specified.")
    listing = {"country": country, "workers": positive_number(workers, "Worker count"),
               "skills": skill_labels(selected, extra)}
    if experience_options[choice]:
        listing["experience"] = experience_options[choice]
    return listing


def multiple_listings(groups):
    updates = {}
    for row in re.split(r"[;؛\n]", groups):
        if not row.strip():
            continue
        fields = [field.strip() for field in row.split("|")]
        if len(fields) not in (4, 5):
            raise SystemExit("For each group, enter listing number | country code | worker count | skills | experience. Experience is optional.")
        slot, country, workers, skills = fields[:4]
        experience = fields[4] if len(fields) == 5 else form.get("experience", "Not specified")
        slot = str(positive_number(slot, "Listing number"))
        if slot in updates:
            raise SystemExit(f"Listing number {slot} appears twice. Give each group its own number.")
        updates[slot] = make_listing(country.upper(), workers, {}, skills, experience)
    if not updates:
        raise SystemExit("Enter at least one group to save.")
    return updates


if operation != "View listings":
    if operation == "Save multiple listings":
        listings.update(multiple_listings(form.get("groups", "")))
    elif operation in ("Save listing", "Remove listing"):
        slot = str(positive_number(form["slot"], "Listing number"))
        if operation == "Remove listing":
            listings.pop(slot, None)
        else:
            listings[slot] = make_listing(nationality(), form.get("workers"), form, form.get("extra_skills", ""),
                                          form.get("experience", "Not specified"))
    else:
        raise SystemExit("Unknown operation.")
    ordered = dict(sorted(listings.items(), key=lambda item: int(item[0])))
    path.write_text(json.dumps(ordered, indent=2, ensure_ascii=False) + "\n")

with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as summary:
    print("## Local transfers\n", file=summary)
    if not listings:
        print("No listings.", file=summary)
    else:
        print("| Listing number | Nationality | Workers | Experience | Skills |\n|---|---|---|---|---|", file=summary)
        for slot, entry in sorted(listings.items(), key=lambda item: int(item[0])):
            code = entry["country"]
            country = catalog["nationalities"].get(code, [code])[0]
            skills = ", ".join(pair[0] for pair in entry["skills"])
            workers = entry.get("workers", "Not set")
            experience = {"experienced": "Experienced", "first_timer": "First timer"}.get(entry.get("experience"), "Not specified")
            print(f"| {slot} | {country} | {workers} | {experience} | {skills} |", file=summary)
