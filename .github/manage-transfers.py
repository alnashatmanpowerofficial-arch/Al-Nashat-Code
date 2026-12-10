"""Apply the owner's selection using only public nationality and skill codes."""
import json
import os
from pathlib import Path

catalog = json.loads(Path("transfers/catalog.json").read_text())
path = Path("transfers/listings.json")
listings = json.loads(path.read_text())
form = json.loads(os.environ["FORM_INPUTS"])
operation = form["operation"]

if operation != "View listings":
    slot = str(form["slot"])
    if not slot.isascii() or not slot.isdigit() or int(slot) < 1:
        raise SystemExit("Use a positive whole number for the listing number.")
    slot = str(int(slot))
    if operation == "Remove listing":
        listings.pop(slot, None)
    elif operation == "Save listing":
        selected = form["nationality"]
        countries = {f"{names[0]} ({code})": code for code, names in catalog["nationalities"].items()}
        skills = [key for key in catalog["skills"] if form.get(key) is True]
        if selected not in countries or not skills:
            raise SystemExit("Choose a nationality and at least one skill before saving.")
        listings[slot] = {"country": countries[selected], "skills": skills}
    else:
        raise SystemExit("Unknown operation.")
    ordered = dict(sorted(listings.items(), key=lambda item: int(item[0])))
    path.write_text(json.dumps(ordered, indent=2) + "\n")

with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as summary:
    print("## Local transfers\n", file=summary)
    if not listings:
        print("No listings.", file=summary)
    else:
        print("| Listing number | Nationality | Skills |\n|---|---|---|", file=summary)
        for slot, entry in sorted(listings.items(), key=lambda item: int(item[0])):
            country = catalog["nationalities"][entry["country"]][0]
            skills = ", ".join(catalog["skills"][key][0] for key in entry["skills"])
            print(f"| {slot} | {country} | {skills} |", file=summary)
