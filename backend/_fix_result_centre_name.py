from pathlib import Path

files = [
    "ReportService.cs",
    "PrathamikReportService.cs",
    "PraveshikaReportService.cs",
    "SubodhReportService.cs",
    "SambhashanReportService.cs",
]
root = Path(r"z:\mrsexam\backend\mrsexam-backend\Services")

old = (
    "\t\tawait GradeDisplayHelper.ApplyGradeNamesAsync(_db, rows, cancellationToken);\n"
    "\t\tstring regionName = null;\n"
    "\t\tif (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)\n"
    "\t\t{\n"
    "\t\t\tregionName = await (from r in _db.Regions.AsNoTracking()\n"
    "\t\t\t\twhere (int?)r.RegionNo == regionNo\n"
    "\t\t\t\tselect r.RegionName).FirstOrDefaultAsync(cancellationToken);\n"
    "\t\t}\n"
    '\t\tReportHeaderDto header = BuildHeader(session, (normalizedMode == "named") ? "Result Sheet" : "Result Sheet (No Name)", centreCode, null, regionName);'
)

new = (
    "\t\tawait GradeDisplayHelper.ApplyGradeNamesAsync(_db, rows, cancellationToken);\n"
    "\t\tstring regionName = null;\n"
    "\t\tif (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)\n"
    "\t\t{\n"
    "\t\t\tregionName = await (from r in _db.Regions.AsNoTracking()\n"
    "\t\t\t\twhere (int?)r.RegionNo == regionNo\n"
    "\t\t\t\tselect r.RegionName).FirstOrDefaultAsync(cancellationToken);\n"
    "\t\t}\n"
    "\t\tstring centreName = null;\n"
    "\t\tif (!string.IsNullOrWhiteSpace(centreCode))\n"
    "\t\t{\n"
    "\t\t\tcentreName = await (from c in _db.Centres.AsNoTracking()\n"
    "\t\t\t\twhere c.CentreNo == centreCode\n"
    "\t\t\t\tselect c.CentreName).FirstOrDefaultAsync(cancellationToken);\n"
    "\t\t}\n"
    '\t\tReportHeaderDto header = BuildHeader(session, (normalizedMode == "named") ? "Result Sheet" : "Result Sheet (No Name)", centreCode, centreName, regionName);'
)

for name in files:
    path = root / name
    text = path.read_text(encoding="utf-8")
    if old not in text:
        print("NO MATCH", name)
        idx = text.find("Result Sheet (No Name)")
        print(repr(text[max(0, idx - 220): idx + 140]) if idx >= 0 else "none")
        continue
    path.write_text(text.replace(old, new, 1), encoding="utf-8")
    print("OK", name)
